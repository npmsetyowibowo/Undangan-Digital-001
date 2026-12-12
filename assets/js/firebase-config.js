/* Kunci web Firebase memang publik; keamanan ada di firestore.rules + Anonymous Auth + App Check.
   JANGAN taruh service-account di sini. */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDPbIA3pgBaCRWL3edv3QFv6nwV8ghlZVI",
  authDomain: "undangan-1-gondrong.firebaseapp.com",
  projectId: "undangan-1-gondrong",
  storageBucket: "undangan-1-gondrong.firebasestorage.app",
  messagingSenderId: "694663162112",
  appId: "1:694663162112:web:f9bad40ae024d196f62be5",
  measurementId: "G-K4JM2KCCWG"
};
window.FIREBASE_APPCHECK_KEY = ""; // isi site key reCAPTCHA v3 setelah App Check disiapkan
