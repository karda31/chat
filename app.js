// mIRC Online - Pure Frontend (Firebase)

let currentUser = null;   // { uid, email, nick }
let currentChannel = "turkiye";
let messagesRef = null;
let presenceRef = null;
let channelUsers = {};

const nickColors = [
  "#ff6b6b", "#4ecdc4", "#45b7d1", "#96ceb4", "#ffeaa7",
  "#dfe6e9", "#fd79a8", "#a29bfe", "#74b9ff", "#55efc4",
  "#fab1a0", "#e17055", "#00b894", "#fdcb6e", "#e84393"
];

function getNickColor(nick) {
  let hash = 0;
  for (let i = 0; i < nick.length; i++) hash = nick.charCodeAt(i) + ((hash << 5) - hash);
  return nickColors[Math.abs(hash) % nickColors.length];
}

function escapeHtml(t) {
  const d = document.createElement("div");
  d.textContent = t;
  return d.innerHTML;
}

function formatTime(ts) {
  const d = new Date(ts || Date.now());
  return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

// DOM
const authScreen = document.getElementById("auth-screen");
const chatScreen = document.getElementById("chat-screen");
const messagesEl = document.getElementById("messages");
const inputEl = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");
const myNickEl = document.getElementById("my-nick");
const userListEl = document.getElementById("user-list");
const userCountEl = document.getElementById("user-count");
const statusEl = document.getElementById("connection-status");
const sbInfo = document.getElementById("sb-info");
const sbTime = document.getElementById("sb-time");
const currentChannelEl = document.getElementById("current-channel");
const topicEl = document.getElementById("channel-topic");

const topics = {
  turkiye: "Türkiye sohbet kanalı | Saygılı olun",
  genel: "Genel sohbet",
  sohbet: "Rahat sohbet ortamı",
  oyun: "Oyun muhabbeti",
  yardim: "Yardım kanalı"
};

// Saat
setInterval(() => {
  sbTime.textContent = new Date().toLocaleTimeString("tr-TR");
}, 1000);

// Tabs
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    const isLogin = tab.dataset.tab === "login";
    document.getElementById("login-form").classList.toggle("hidden", !isLogin);
    document.getElementById("register-form").classList.toggle("hidden", isLogin);
  });
});

// Config kontrolü
if (firebaseConfig.apiKey === "BURAYA_API_KEY") {
  document.getElementById("setup-note").innerHTML = `
    <strong style="color:#ff9800">Kurulum gerekli!</strong><br>
    config.js dosyasını açıp Firebase bilgilerini yapıştır.<br>
    Detaylar için <code>README.txt</code> dosyasına bak.
  `;
}

// ---- Kayıt ----
document.getElementById("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("reg-error");
  errEl.textContent = "";

  const nick = document.getElementById("reg-nick").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const pass = document.getElementById("reg-pass").value;

  if (nick.length < 3) {
    errEl.textContent = "Nick en az 3 karakter olmalı";
    return;
  }

  try {
    const cred = await auth.createUserWithEmailAndPassword(email, pass);
    await cred.user.updateProfile({ displayName: nick });
    // Nick'i database'e de yaz
    await db.ref("users/" + cred.user.uid).set({
      nick: nick,
      email: email,
      createdAt: Date.now()
    });
    // Otomatik giriş olacak (onAuthStateChanged)
  } catch (err) {
    errEl.textContent = err.message.includes("email-already") ? "Bu e-posta zaten kayıtlı" :
                        err.message.includes("weak-password") ? "Şifre çok zayıf" :
                        err.message.includes("invalid-email") ? "Geçersiz e-posta" : err.message;
  }
});

// ---- Giriş ----
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("login-error");
  errEl.textContent = "";

  const email = document.getElementById("login-email").value.trim();
  const pass = document.getElementById("login-pass").value;

  try {
    await auth.signInWithEmailAndPassword(email, pass);
  } catch (err) {
    errEl.textContent = "E-posta veya şifre hatalı";
  }
});

// ---- Auth durumu ----
auth.onAuthStateChanged(async (user) => {
  if (user) {
    let nick = user.displayName;
    if (!nick) {
      const snap = await db.ref("users/" + user.uid).once("value");
      nick = snap.val()?.nick || user.email.split("@")[0];
    }
    currentUser = { uid: user.uid, email: user.email, nick };
    myNickEl.textContent = nick;
    authScreen.classList.add("hidden");
    chatScreen.classList.remove("hidden");
    inputEl.disabled = false;
    sendBtn.disabled = false;
    statusEl.textContent = "Bağlı: " + nick;
    sbInfo.textContent = "Online";
    joinChannel(currentChannel);
  } else {
    currentUser = null;
    authScreen.classList.remove("hidden");
    chatScreen.classList.add("hidden");
  }
});

// ---- Kanal ----
function joinChannel(channelId) {
  // Eski dinleyicileri kaldır
  if (messagesRef) messagesRef.off();
  if (presenceRef) {
    presenceRef.onDisconnect().cancel();
    presenceRef.remove();
  }

  currentChannel = channelId;
  currentChannelEl.textContent = "#" + channelId;
  topicEl.textContent = topics[channelId] || "Kanal";

  document.querySelectorAll("#channel-list li").forEach(li => {
    li.classList.toggle("active", li.dataset.channel === channelId);
  });

  messagesEl.innerHTML = "";
  addSystem(`${currentUser.nick} joined #${channelId}`);

  // Mesajları dinle
  messagesRef = db.ref("channels/" + channelId + "/messages").limitToLast(80);
  messagesRef.on("child_added", (snap) => {
    const msg = snap.val();
    if (msg) addMessage(msg);
  });

  // Presence (online kullanıcılar)
  const uid = currentUser.uid;
  presenceRef = db.ref("channels/" + channelId + "/online/" + uid);
  presenceRef.set({
    nick: currentUser.nick,
    uid: uid,
    lastSeen: Date.now()
  });
  presenceRef.onDisconnect().remove();

  // Online listesini dinle
  db.ref("channels/" + channelId + "/online").on("value", (snap) => {
    channelUsers = snap.val() || {};
    renderUsers();
  });
}

function renderUsers() {
  const list = Object.values(channelUsers);
  userListEl.innerHTML = "";
  userCountEl.textContent = `(${list.length})`;
  list.sort((a, b) => a.nick.localeCompare(b.nick)).forEach(u => {
    const li = document.createElement("li");
    if (u.uid === currentUser.uid) li.classList.add("me");
    li.textContent = u.nick;
    userListEl.appendChild(li);
  });
}

function addMessage(msg) {
  const div = document.createElement("div");
  const isOwn = msg.uid === currentUser?.uid;
  div.className = "message" + (isOwn ? " own" : "");

  if (msg.type === "system") {
    div.classList.add("system");
    div.innerHTML = `<span class="time">[${formatTime(msg.time)}]</span><span class="text">*** ${escapeHtml(msg.text)}</span>`;
  } else if (msg.type === "action") {
    div.innerHTML = `<span class="time">[${formatTime(msg.time)}]</span><span class="text">* <span style="color:${getNickColor(msg.nick)}">${escapeHtml(msg.nick)}</span> ${escapeHtml(msg.text)}</span>`;
  } else {
    const color = isOwn ? "#81c784" : getNickColor(msg.nick);
    div.innerHTML = `
      <span class="time">[${formatTime(msg.time)}]</span>
      <span class="nick" style="color:${color}">&lt;${escapeHtml(msg.nick)}&gt;</span>
      <span class="text">${escapeHtml(msg.text)}</span>
    `;
  }
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function addSystem(text) {
  // Sistem mesajını da database'e yazmıyoruz, sadece lokal
  const div = document.createElement("div");
  div.className = "message system";
  div.innerHTML = `<span class="time">[${formatTime()}]</span><span class="text">*** ${escapeHtml(text)}</span>`;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// Mesaj gönder
function sendMessage() {
  const text = inputEl.value.trim();
  if (!text || !currentUser) return;

  if (text.startsWith("/")) {
    handleCommand(text);
  } else {
    const msg = {
      uid: currentUser.uid,
      nick: currentUser.nick,
      text: text,
      time: Date.now(),
      type: "message"
    };
    db.ref("channels/" + currentChannel + "/messages").push(msg);
  }
  inputEl.value = "";
  inputEl.focus();
}

function handleCommand(cmd) {
  const parts = cmd.slice(1).trim().split(/\s+/);
  const command = parts[0].toLowerCase();
  const arg = parts.slice(1).join(" ");

  if (command === "me" && arg) {
    db.ref("channels/" + currentChannel + "/messages").push({
      uid: currentUser.uid,
      nick: currentUser.nick,
      text: arg,
      time: Date.now(),
      type: "action"
    });
  } else if (command === "nick" && arg) {
    // Nick değiştir (sadece görünen)
    currentUser.nick = arg.slice(0, 20);
    myNickEl.textContent = currentUser.nick;
    auth.currentUser.updateProfile({ displayName: currentUser.nick });
    db.ref("users/" + currentUser.uid).update({ nick: currentUser.nick });
    // Presence güncelle
    if (presenceRef) presenceRef.update({ nick: currentUser.nick });
    addSystem(`${currentUser.nick} is now known as ${arg}`);
  } else if (command === "join" && arg) {
    const ch = arg.replace(/^#/, "").toLowerCase();
    joinChannel(ch);
  } else if (command === "clear") {
    messagesEl.innerHTML = "";
    addSystem("Buffer cleared");
  } else if (command === "help") {
    addSystem("Komutlar: /me /nick /join /clear /help");
  } else {
    addSystem("Bilinmeyen komut: " + command);
  }
}

// Eventler
sendBtn.addEventListener("click", sendMessage);
inputEl.addEventListener("keydown", e => { if (e.key === "Enter") sendMessage(); });

document.getElementById("channel-list").addEventListener("click", e => {
  if (e.target.tagName === "LI") {
    joinChannel(e.target.dataset.channel);
  }
});

document.getElementById("join-btn").addEventListener("click", () => {
  const name = prompt("Kanal adı (örnek: test):");
  if (name) joinChannel(name.replace(/^#/, "").toLowerCase());
});

document.getElementById("btn-logout").addEventListener("click", () => {
  if (presenceRef) presenceRef.remove();
  auth.signOut();
});

myNickEl.addEventListener("click", () => {
  const n = prompt("Yeni nick:", currentUser?.nick);
  if (n && n.trim()) handleCommand("/nick " + n.trim());
});
