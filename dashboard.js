import { auth, db } from "./firebase.js";
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById("userRole").innerText = user.displayName || user.email || "OPERATOR";
    loadDashboard();
  } else {
    window.location.href = "index.html";
  }
});

document.getElementById("logout").onclick = async () => {
  await signOut(auth);
  window.location.href = "index.html";
};

async function loadDashboard() {
  const tbody = document.getElementById("recentTable");

  try {
    const snap = await getDocs(
      query(collection(db, "markers"), orderBy("createdAt", "asc"))
    );
    const data = [];
    snap.forEach(docSnap => data.push({ id: docSnap.id, ...docSnap.data() }));

    // ---- STATS ----
    const totalEntries = data.length;
    const totalPcs = data.reduce((s, i) => s + (Number(i.markerPcs) || 0), 0);
    const effList = data.map(i => Number(i.markerEfficiency) || 0).filter(e => e > 0);
    const avgEff = effList.length ? (effList.reduce((a, b) => a + b, 0) / effList.length).toFixed(2) : 0;
    const totalSaveOver = data.reduce((s, i) => s + (Number(i.saveOver) || 0), 0).toFixed(2);

    document.getElementById("statEntries").innerText = totalEntries;
    document.getElementById("statPcs").innerText = totalPcs;
    document.getElementById("statEff").innerText = avgEff + "%";
    document.getElementById("statSaveOver").innerText = totalSaveOver;

    // ---- RECENT 8 (শেষ ৮টি, নতুন উপরে) ----
    tbody.innerHTML = "";
    if (data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="padding:30px; text-align:center;">NO MARKER ENTRIES YET</td></tr>';
      return;
    }

    data.slice(-8).reverse().forEach((p, i) => {
      const eff = Number(p.markerEfficiency) || 0;
      const effClass = eff >= 90 ? "high" : eff >= 75 ? "mid" : "low";
      tbody.innerHTML += `
        <tr>
          <td>${i + 1}</td>
          <td>${p.date || ""}</td>
          <td>${(p.operatorName || "").toUpperCase()}</td>
          <td>${(p.srFull || "").toUpperCase()}</td>
          <td>${(p.buyerName || "").toUpperCase()}</td>
          <td>${(p.styleNo || "").toUpperCase()}</td>
          <td>${p.markerPcs || 0}</td>
          <td><span class="eff-pill ${effClass}">${eff ? eff + "%" : "0%"}</span></td>
        </tr>
      `;
    });
  } catch (err) {
    console.error(err);
    tbody.innerHTML = '<tr><td colspan="8" style="padding:30px; text-align:center; color:#e74c3c;">FAILED TO LOAD DATA</td></tr>';
  }
}
