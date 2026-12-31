import { auth, db } from "./firebase.js";
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc,
  doc, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

let editing = { collection: null, id: null };

onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById("userRole").innerText = user.displayName || user.email || "OPERATOR";
    ["buyers","operators","items","floors","tables","companies"].forEach(loadList);
  } else {
    window.location.href = "index.html";
  }
});

document.getElementById("logout").onclick = async () => {
  await signOut(auth);
  window.location.href = "index.html";
};

window.switchTab = function (coll, btn) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
  document.getElementById("tab-" + coll).classList.add("active");
};

async function loadList(coll) {
  const tbody = document.getElementById(coll + "Table");
  try {
    const snap = await getDocs(query(collection(db, coll), orderBy("name")));
    tbody.innerHTML = "";
    if (snap.empty) {
      const cols = coll === "companies" ? 4 : 3;
      tbody.innerHTML = `<tr><td colspan="${cols}" style="padding:20px; text-align:center;">NO DATA YET</td></tr>`;
      return;
    }
    let i = 1;
    snap.forEach(docSnap => {
      const d = docSnap.data();
      if (coll === "companies") {
        tbody.innerHTML += `
          <tr>
            <td>${i++}</td>
            <td>${(d.name || "").toUpperCase()}</td>
            <td>${(d.code || "").toUpperCase()}</td>
            <td>
              <button class="edit-btn" onclick="editItem('${coll}','${docSnap.id}','${d.name}','${d.code || ""}')">EDIT</button>
              <button class="delete-btn" onclick="deleteItem('${coll}','${docSnap.id}')">DELETE</button>
            </td>
          </tr>`;
      } else {
        tbody.innerHTML += `
          <tr>
            <td>${i++}</td>
            <td>${(d.name || "").toUpperCase()}</td>
            <td>
              <button class="edit-btn" onclick="editItem('${coll}','${docSnap.id}','${d.name}')">EDIT</button>
              <button class="delete-btn" onclick="deleteItem('${coll}','${docSnap.id}')">DELETE</button>
            </td>
          </tr>`;
      }
    });
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="4" style="padding:20px; text-align:center; color:#e74c3c;">FAILED TO LOAD</td></tr>`;
  }
}

window.saveItem = async function (coll) {
  const nameInput = document.getElementById(coll === "companies" ? "companiesName" : coll + "Input");
  const codeInput = coll === "companies" ? document.getElementById("companiesCode") : null;
  const name = nameInput.value.trim().toUpperCase();

  if (!name) { showToast("ENTER NAME", "error"); return; }

  const data = { name };
  if (coll === "companies") {
    const code = codeInput.value.trim().toUpperCase();
    if (!code) { showToast("ENTER CODE", "error"); return; }
    data.code = code;
  }

  try {
    if (editing.collection === coll && editing.id) {
      await updateDoc(doc(db, coll, editing.id), data);
      showToast("UPDATED", "success");
      editing = { collection: null, id: null };
      document.getElementById(coll + "Btn").innerText = "ADD";
    } else {
      data.createdAt = serverTimestamp();
      await addDoc(collection(db, coll), data);
      showToast("ADDED", "success");
    }
    nameInput.value = "";
    if (coll === "companies") codeInput.value = "";
    loadList(coll);
  } catch (err) {
    console.error(err);
    showToast("FAILED TO SAVE", "error");
  }
};

window.editItem = function (coll, id, name, code = "") {
  editing = { collection: coll, id };
  const nameInput = document.getElementById(coll === "companies" ? "companiesName" : coll + "Input");
  nameInput.value = (name || "").toUpperCase();
  if (coll === "companies") document.getElementById("companiesCode").value = (code || "").toUpperCase();
  document.getElementById(coll + "Btn").innerText = "UPDATE";
};

window.deleteItem = async function (coll, id) {
  if (!confirm("DELETE THIS ITEM?")) return;
  await deleteDoc(doc(db, coll, id));
  showToast("DELETED", "success");
  loadList(coll);
};
