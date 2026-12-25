import { auth, provider } from "./firebase.js";
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

const loadingScreen = document.getElementById("loadingScreen");
const loginBox = document.getElementById("loginBox");
const loginMessage = document.getElementById("loginMessage");

function showMessage(msg, color = "#ff6b6b") {
  loginMessage.textContent = msg;
  loginMessage.style.color = color;
}

// ================= CHECK AUTH =================
onAuthStateChanged(auth, (user) => {
  loadingScreen.style.display = "none";
  if (user) {
    window.location.href = "dashboard.html";
  } else {
    loginBox.style.display = "flex";
  }
});

// ================= EMAIL LOGIN =================
document.getElementById("emailLogin").addEventListener("click", async () => {
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
    showMessage("Enter email and password");
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    window.location.href = "dashboard.html";
  } catch (err) {
    console.error(err);
    showMessage("Login failed: " + err.message);
  }
});

// ================= GOOGLE LOGIN =================
document.getElementById("googleLogin").addEventListener("click", async () => {
  try {
    await signInWithPopup(auth, provider);
    window.location.href = "dashboard.html";
  } catch (err) {
    console.error(err);
    showMessage("Google login failed: " + err.message);
  }
});
