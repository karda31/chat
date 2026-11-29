// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAk-zMIOyelZn_KdLfgWQ3ZUgcqCKZkfEI",
  authDomain: "chat-a6b61.firebaseapp.com",
  databaseURL: "https://chat-a6b61-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "chat-a6b61",
  storageBucket: "chat-a6b61.firebasestorage.app",
  messagingSenderId: "169703949034",
  appId: "1:169703949034:web:7ee1aa472708a5c2c28d93",
  measurementId: "G-NMWQWQDMH2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);