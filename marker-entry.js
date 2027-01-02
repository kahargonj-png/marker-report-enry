import { auth, db } from "./firebase.js";
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  addDoc, collection, serverTimestamp,
  getDocs, query, orderBy,
  doc, getDoc, updateDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

let editingId = null;

// ================= FORCE UPPERCASE ON INPUT =================
function forceUppercase() {
  const ids = ["colour","batch","ratio","remarks","styleNo"];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.value = el.value.toUpperCase();
      try { el.setSelectionRange(start, end); } catch (e) {}
    });
  });
}
forceUppercase();

// ================= AUTO DATE + MONTH =================
function setAutoDate() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");

  const dateInput = document.getElementById("markerDate");
  const monthInput = document.getElementById("markerMonth");

  dateInput.value = `${yyyy}-${mm}-${dd}`;
  monthInput.value = now.toLocaleString("en-US", { month: "short" }).toUpperCase();

  dateInput.addEventListener("change", () => {
    const d = new Date(dateInput.value + "T00:00:00");
    if (!isNaN(d)) {
      monthInput.value = d.toLocaleString("en-US", { month: "short" }).toUpperCase();
    }
  });
}
setAutoDate();

// ================= SR AUTO GENERATE =================
function updateSRFull() {
  const company = document.getElementById("srCompany").value;
  const num = document.getElementById("srNumberInput").value.trim();
  const full = document.getElementById("srFull");
  full.value = (company && num) ? `${company}-${num}`.toUpperCase() : "";
}
document.getElementById("srCompany").addEventListener("change", updateSRFull);
document.getElementById("srNumberInput").addEventListener("input", updateSRFull);

// ================= MARKER CONSUMPTION AUTO =================
// Formula: Length × Dia × GSM ÷ 10000000 ÷ Marker PCS × 12
function updateMarkerConsumption() {
  const length = parseFloat(document.getElementById("length").value) || 0;
  const dia = parseFloat(document.getElementById("dia").value) || 0;
  const gsm = parseFloat(document.getElementById("gsm").value) || 0;
  const pcs = parseFloat(document.getElementById("markerPcs").value) || 0;
  const mc = document.getElementById("markerConsumption");

  if (length && dia && gsm && pcs) {
    const result = (length * dia * gsm) / 10000000 / pcs * 12;
    mc.value = result.toFixed(2);
  } else {
    mc.value = "";
  }
  updateSaveOver();
}
document.getElementById("length").addEventListener("input", updateMarkerConsumption);
document.getElementById("dia").addEventListener("input", updateMarkerConsumption);
document.getElementById("gsm").addEventListener("input", updateMarkerConsumption);
document.getElementById("markerPcs").addEventListener("input", updateMarkerConsumption);

// ================= SAVE/OVER AUTO =================
function updateSaveOver() {
  const booking = parseFloat(document.getElementById("bookingConsumption").value) || 0;
  const marker = parseFloat(document.getElementById("markerConsumption").value) || 0;
  const saveOver = document.getElementById("saveOver");
  saveOver.value = (booking && marker) ? (booking - marker).toFixed(2) : "";
}
document.getElementById("bookingConsumption").addEventListener("input", updateSaveOver);

// ================= LOAD DROPDOWN =================
async function loadDropdown(coll, selectId, valueField = "name", labelField = "name", selected = "") {
  const sel = document.getElementById(selectId);
  sel.innerHTML = `<option value="">SELECT</option>`;
  try {
    const snap = await getDocs(query(collection(db, coll), orderBy(labelField)));
    snap.forEach(docSnap => {
      const d = docSnap.data();
      const opt = document.createElement("option");
      const val = (d[valueField] || d.name || "").toString().toUpperCase();
      const label = (d[labelField] || d.name || "").toString().toUpperCase();
      opt.value = val;
      opt.textContent = label;
      if (val === (selected || "").toUpperCase()) opt.selected = true;
      sel.appendChild(opt);
    });
  } catch (err) {
    console.error(coll + " load failed:", err);
  }
  if (window.refreshCustomSelect) window.refreshCustomSelect(selectId);
}

async function loadAllDropdowns(selected = {}) {
  await loadDropdown("operators", "operatorName", "name", "name", selected.operatorName || "");
  await loadDropdown("companies", "srCompany", "code", "name", selected.srCompany || "");
  await loadDropdown("buyers", "buyerName", "name", "name", selected.buyerName || "");
  await loadDropdown("items", "itemName", "name", "name", selected.itemName || "");
  await loadDropdown("floors", "floor", "name", "name", selected.floor || "");
  await loadDropdown("tables", "tableNo", "name", "name", selected.tableNo || "");
}

// ================= LOAD STYLE & COLOUR SUGGESTIONS =================
async function loadStyleSuggestions() {
  const styleList = document.getElementById("styleList");
  const colourList = document.getElementById("colourList");

  try {
    const snap = await getDocs(collection(db, "markers"));
    const styles = new Set();
    const colours = new Set();

    snap.forEach(docSnap => {
      const d = docSnap.data();
      const s = (d.styleNo || "").toString().trim().toUpperCase();
      const c = (d.colour || "").toString().trim().toUpperCase();
      if (s) styles.add(s);
      if (c) colours.add(c);
    });

    if (styleList) {
      styleList.innerHTML = [...styles].sort().map(s => `<option value="${s}"></option>`).join("");
    }
    if (colourList) {
      colourList.innerHTML = [...colours].sort().map(c => `<option value="${c}"></option>`).join("");
    }
  } catch (err) {
    console.error("Suggestion load failed:", err);
  }
}

// ================= LOAD EDIT DATA =================
async function loadEditData(id) {
  try {
    const docSnap = await getDoc(doc(db, "markers", id));
    if (docSnap.exists()) {
      const p = docSnap.data();

      document.getElementById("markerDate").value = p.date || "";
      document.getElementById("markerMonth").value = p.month || "";
      document.getElementById("srNumberInput").value = p.srNumber || "";
      document.getElementById("srFull").value = p.srFull || "";
      document.getElementById("styleNo").value = (p.styleNo || "").toUpperCase();
      document.getElementById("colour").value = p.colour || "";
      document.getElementById("batch").value = p.batch || "";
      document.getElementById("ratio").value = p.ratio || "";
      document.getElementById("markerPcs").value = p.markerPcs || "";
      document.getElementById("gsm").value = p.gsm || "";
      document.getElementById("dia").value = p.dia || "";
      document.getElementById("length").value = p.length || "";
      document.getElementById("markerEfficiency").value = p.markerEfficiency || "";
      document.getElementById("bookingEfficiency").value = p.bookingEfficiency || "";
      document.getElementById("markerConsumption").value = p.markerConsumption || "";
      document.getElementById("bookingConsumption").value = p.bookingConsumption || "";
      document.getElementById("saveOver").value = p.saveOver || "";
      document.getElementById("remarks").value = p.remarks || "";

      await loadAllDropdowns(p);
      await loadStyleSuggestions();

      editingId = id;
      document.getElementById("saveMarker").innerHTML = "UPDATE MARKER";
      document.getElementById("cancelEdit").style.display = "inline-block";
      showToast("Editing mode enabled", "success");
    }
  } catch (err) {
    console.error(err);
    showToast("Failed to load data", "error");
  }
}

// ================= USER CHECK =================
onAuthStateChanged(auth, async (user) => {
  if (user) {
    document.getElementById("userRole").innerText = user.displayName || user.email || "Operator";
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('edit');
    if (editId) {
      await loadEditData(editId);
    } else {
      await loadAllDropdowns();
      await loadStyleSuggestions();
    }
  } else {
    window.location.href = "index.html";
  }
});

// ================= LOGOUT =================
document.getElementById("logout").onclick = async () => {
  await signOut(auth);
  window.location.href = "index.html";
};

// ================= SAVE / UPDATE =================
document.getElementById("saveMarker").onclick = async () => {
  const data = {
    date: document.getElementById("markerDate").value,
    month: document.getElementById("markerMonth").value.toUpperCase(),
    operatorName: document.getElementById("operatorName").value.toUpperCase(),
    srCompany: document.getElementById("srCompany").value.toUpperCase(),
    srNumber: document.getElementById("srNumberInput").value.trim(),
    srFull: document.getElementById("srFull").value.toUpperCase(),
    buyerName: document.getElementById("buyerName").value.toUpperCase(),
    styleNo: document.getElementById("styleNo").value.trim().toUpperCase(),
    itemName: document.getElementById("itemName").value.toUpperCase(),
    colour: document.getElementById("colour").value.trim().toUpperCase(),
    batch: document.getElementById("batch").value.trim().toUpperCase(),
    floor: document.getElementById("floor").value.toUpperCase(),
    tableNo: document.getElementById("tableNo").value.toUpperCase(),
    ratio: document.getElementById("ratio").value.trim().toUpperCase(),
    markerPcs: Number(document.getElementById("markerPcs").value) || 0,
    gsm: Number(document.getElementById("gsm").value) || 0,
    dia: Number(document.getElementById("dia").value) || 0,
    length: Number(document.getElementById("length").value) || 0,
    markerEfficiency: parseFloat(document.getElementById("markerEfficiency").value) || 0,
    bookingEfficiency: parseFloat(document.getElementById("bookingEfficiency").value) || 0,
    markerConsumption: parseFloat(document.getElementById("markerConsumption").value) || 0,
    bookingConsumption: parseFloat(document.getElementById("bookingConsumption").value) || 0,
    saveOver: parseFloat(document.getElementById("saveOver").value) || 0,
    remarks: document.getElementById("remarks").value.trim().toUpperCase()
  };

  if (!data.operatorName) { showToast("Select Operator", "error"); return; }
  if (!data.srCompany || !data.srNumber) { showToast("Select Company and enter SR Number", "error"); return; }
  if (!data.buyerName) { showToast("Select Buyer", "error"); return; }
  if (!data.styleNo) { showToast("Enter Style", "error"); return; }

  try {
    if (editingId) {
      await updateDoc(doc(db, "markers", editingId), data);
      showToast("Updated Successfully", "success");
      setTimeout(() => { window.location.href = "marker-view.html"; }, 1000);
    } else {
      data.createdAt = serverTimestamp();
      await addDoc(collection(db, "markers"), data);
      showToast("Marker Saved Successfully", "success");

      [
        "operatorName","srCompany","srNumberInput","srFull",
        "buyerName","styleNo","itemName","colour","batch",
        "floor","tableNo","ratio","markerPcs","gsm","dia","length",
        "markerEfficiency","bookingEfficiency","markerConsumption",
        "bookingConsumption","saveOver","remarks"
      ].forEach(id => {
        const el = document.getElementById(id);
        if (el.tagName === "SELECT") el.selectedIndex = 0;
        else el.value = "";
      });

      await loadStyleSuggestions();
    }
  } catch (err) {
    console.error(err);
    showToast("Failed to save", "error");
  }
};

// ================= CANCEL EDIT =================
document.getElementById("cancelEdit").onclick = () => {
  editingId = null;
  const url = new URL(window.location);
  url.searchParams.delete('edit');
  window.history.replaceState({}, '', url);
  window.location.href = "marker-entry.html";
};
