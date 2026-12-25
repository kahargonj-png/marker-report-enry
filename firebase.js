// Firebase App
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";

// Firebase Authentication
import {
  getAuth,
  GoogleAuthProvider
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

// Firebase Firestore Database
import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

// Firebase Configuration (নতুন প্রজেক্ট)
const firebaseConfig = {
  apiKey: "AIzaSyAo6S8uyGOdMvPqU5K-Qy-6eYbf3dISHIc",
  authDomain: "marker-report-entry.firebaseapp.com",
  projectId: "marker-report-entry",
  storageBucket: "marker-report-entry.firebasestorage.app",
  messagingSenderId: "153712003033",
  appId: "1:153712003033:web:54fc69f4e6175ac9dfbbc8",
  measurementId: "G-R5DPCEDLM6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Services
export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();
export const db = getFirestore(app);

// Google Account Select
provider.setCustomParameters({
  prompt: "select_account"
});
