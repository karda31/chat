========================================
   mIRC Online - Kurulum (npm yok)
========================================

Bu tamamen bir SİTE. npm install falan yok.
Sadece tarayıcıda çalışır.

----------------------------------------
1. Firebase ücretsiz hesap aç (1 kere)
----------------------------------------
1. https://console.firebase.google.com adresine git
2. Google hesabınla giriş yap
3. "Create a project" / "Add project" tıkla
4. Proje adı ver (örnek: mirc-sohbet) → Devam
5. Google Analytics'i istersen kapat → Create project

----------------------------------------
2. Authentication aç
----------------------------------------
Sol menüden:
Authentication → Get started → Sign-in method
→ Email/Password → Enable → Save

----------------------------------------
3. Realtime Database aç
----------------------------------------
Sol menüden:
Realtime Database → Create Database
→ "Start in test mode" seç (geliştirme için)
→ Lokasyon olarak europe-west1 veya en yakınını seç
→ Enable

----------------------------------------
4. Web App ekle ve config al
----------------------------------------
Sol üstte dişli → Project settings
Aşağı kaydır → "Your apps" → </>(Web) ikonuna tıkla
App nickname ver → Register app

Çıkan config şöyle bir şey olacak:

const firebaseConfig = {
  apiKey: "AIza....",
  authDomain: "xxx.firebaseapp.com",
  databaseURL: "https://xxx.firebaseio.com",
  projectId: "xxx",
  storageBucket: "xxx.appspot.com",
  messagingSenderId: "123456",
  appId: "1:123456:web:abc"
};

----------------------------------------
5. config.js dosyasını düzenle
----------------------------------------
mirc-site klasöründeki config.js dosyasını aç.
İçindeki BURAYA_... yazan yerlere
Firebase'den aldığın değerleri yapıştır.

Kaydet.

----------------------------------------
6. Siteyi aç
----------------------------------------
index.html dosyasına çift tıkla
veya Live Server / herhangi bir hosting ile aç.

Artık:
- Hesap açabilirsin
- Giriş yapabilirsin
- Gerçek online sohbet çalışır
- Birden fazla kişi aynı anda yazabilir

----------------------------------------
Notlar
----------------------------------------
- Test mode'da herkes okuyup yazabilir (geliştirme için normal)
- İleride güvenlik kuralları ekleyebilirsin
- Hiçbir sunucu çalıştırmana gerek yok
- Netlify, Vercel, GitHub Pages'e de atabilirsin

Sorun olursa config.js'yi kontrol et.
========================================
