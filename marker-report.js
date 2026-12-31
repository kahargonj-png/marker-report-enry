import { auth, db } from "./firebase.js";
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

let allData = [];
let filteredData = [];

// Month map (3-letter → number)
const MONTH_MAP = {
  "JAN": 1, "FEB": 2, "MAR": 3, "APR": 4, "MAY": 5, "JUN": 6,
  "JUL": 7, "AUG": 8, "SEP": 9, "OCT": 10, "NOV": 11, "DEC": 12
};
const MONTH_ORDER = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];

// ================= USER CHECK =================
onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById("userRole").innerText = user.displayName || user.email || "OPERATOR";
    initReport();
  } else {
    window.location.href = "index.html";
  }
});

// ================= LOGOUT =================
document.getElementById("logout").onclick = async () => {
  await signOut(auth);
  window.location.href = "index.html";
};

// ================= INIT =================
async function initReport() {
  await loadAllData();
  populateFilters();
  resetStats();
}

// ================= LOAD DATA =================
async function loadAllData() {
  try {
    const snapshot = await getDocs(
      query(collection(db, "markers"), orderBy("createdAt", "asc"))
    );
    allData = [];
    snapshot.forEach((docSnap) => {
      allData.push({ id: docSnap.id, ...docSnap.data() });
    });
  } catch (err) {
    console.error(err);
    showToast("FAILED TO LOAD DATA", "error");
  }
}

// ================= POPULATE FILTERS =================
function populateFilters() {
  // Other filters
  const fields = [
    { id: "filterOperator", key: "operatorName" },
    { id: "filterBuyer", key: "buyerName" },
    { id: "filterStyle", key: "styleNo" },
    { id: "filterItem", key: "itemName" },
    { id: "filterColour", key: "colour" },
    { id: "filterFloor", key: "floor" },
    { id: "filterTable", key: "tableNo" }
  ];

  fields.forEach(({ id, key }) => {
    const sel = document.getElementById(id);
    const values = [...new Set(
      allData.map(i => (i[key] || "").toString().trim().toUpperCase()).filter(Boolean)
    )].sort();
    sel.innerHTML = `<option value="">ALL</option>` +
      values.map(v => `<option value="${v}">${v}</option>`).join("");
    if (window.refreshCustomSelect) window.refreshCustomSelect(id);
  });

  // Month range dropdowns — শুধু 12টি মাস
  const months = MONTH_ORDER;
  ["filterFromMonth", "filterToMonth"].forEach(id => {
    const sel = document.getElementById(id);
    const label = id === "filterFromMonth" ? "FROM MONTH" : "TO MONTH";
    sel.innerHTML = `<option value="">${label}</option>` +
      months.map(m => `<option value="${m}">${m}</option>`).join("");
    if (window.refreshCustomSelect) window.refreshCustomSelect(id);
  });
}

// ================= APPLY FILTERS =================
window.applyFilters = function () {
  const fromDate = document.getElementById("filterFromDate").value;
  const toDate = document.getElementById("filterToDate").value;
  const fromMonth = document.getElementById("filterFromMonth").value;
  const toMonth = document.getElementById("filterToMonth").value;
  const fOperator = document.getElementById("filterOperator").value;
  const fBuyer = document.getElementById("filterBuyer").value;
  const fStyle = document.getElementById("filterStyle").value;
  const fItem = document.getElementById("filterItem").value;
  const fColour = document.getElementById("filterColour").value;
  const fFloor = document.getElementById("filterFloor").value;
  const fTable = document.getElementById("filterTable").value;

  const fromMonthNum = fromMonth ? MONTH_MAP[fromMonth] : 0;
  const toMonthNum = toMonth ? MONTH_MAP[toMonth] : 99;

  filteredData = allData.filter((p) => {
    // Date Range
    if (fromDate && (p.date || "") < fromDate) return false;
    if (toDate && (p.date || "") > toDate) return false;

    // Month Range
    const pMonth = (p.month || "").toString().trim().toUpperCase();
    const pMonthNum = MONTH_MAP[pMonth] || 0;
    if (fromMonthNum && pMonthNum < fromMonthNum) return false;
    if (toMonthNum !== 99 && pMonthNum > toMonthNum) return false;

    // Other filters
    if (fOperator && (p.operatorName || "").toString().trim().toUpperCase() !== fOperator) return false;
    if (fBuyer && (p.buyerName || "").toString().trim().toUpperCase() !== fBuyer) return false;
    if (fStyle && (p.styleNo || "").toString().trim().toUpperCase() !== fStyle) return false;
    if (fItem && (p.itemName || "").toString().trim().toUpperCase() !== fItem) return false;
    if (fColour && (p.colour || "").toString().trim().toUpperCase() !== fColour) return false;
    if (fFloor && (p.floor || "").toString().trim().toUpperCase() !== fFloor) return false;
    if (fTable && (p.tableNo || "").toString().trim().toUpperCase() !== fTable) return false;

    return true;
  });

  renderReport();
};

// ================= CLEAR FILTERS =================
window.clearFilters = function () {
  document.getElementById("filterFromDate").value = "";
  document.getElementById("filterToDate").value = "";

  ["filterFromMonth","filterToMonth","filterOperator","filterBuyer","filterStyle",
   "filterItem","filterColour","filterFloor","filterTable"].forEach(id => {
    document.getElementById(id).value = "";
    if (window.refreshCustomSelect) window.refreshCustomSelect(id);
  });

  filteredData = [];
  document.getElementById("reportTable").innerHTML =
    '<tr><td colspan="22" style="padding:40px; text-align:center;">SELECT FILTERS AND CLICK APPLY FILTERS</td></tr>';
  resetStats();
};

// ================= RESET STATS =================
function resetStats() {
  document.getElementById("statEntries").innerText = 0;
  document.getElementById("statPcs").innerText = 0;
  document.getElementById("statEff").innerText = "0%";
  document.getElementById("statSaveOver").innerText = 0;
}

// ================= RENDER REPORT =================
function renderReport() {
  const tbody = document.getElementById("reportTable");
  tbody.innerHTML = "";

  if (filteredData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="22" style="padding:40px; text-align:center;">NO DATA FOUND FOR SELECTED FILTERS</td></tr>';
    resetStats();
    return;
  }

  const totalPcs = filteredData.reduce((s, i) => s + (Number(i.markerPcs) || 0), 0);
  const effList = filteredData.map(i => Number(i.markerEfficiency) || 0).filter(e => e > 0);
  const avgEff = effList.length ? (effList.reduce((a, b) => a + b, 0) / effList.length).toFixed(2) : 0;
  const totalSaveOver = filteredData.reduce((s, i) => s + (Number(i.saveOver) || 0), 0).toFixed(2);

  document.getElementById("statEntries").innerText = filteredData.length;
  document.getElementById("statPcs").innerText = totalPcs;
  document.getElementById("statEff").innerText = avgEff + "%";
  document.getElementById("statSaveOver").innerText = totalSaveOver;

  let html = "";
  filteredData.forEach(p => {
    html += `
      <tr>
        <td>${p.date || ""}</td>
        <td>${(p.month || "").toUpperCase()}</td>
        <td>${(p.operatorName || "").toUpperCase()}</td>
        <td>${(p.srFull || "").toUpperCase()}</td>
        <td>${(p.buyerName || "").toUpperCase()}</td>
        <td>${(p.styleNo || "").toUpperCase()}</td>
        <td>${(p.itemName || "").toUpperCase()}</td>
        <td>${(p.colour || "").toUpperCase()}</td>
        <td>${(p.batch || "").toUpperCase()}</td>
        <td>${(p.floor || "").toUpperCase()}</td>
        <td>${(p.tableNo || "").toUpperCase()}</td>
        <td>${(p.ratio || "").toUpperCase()}</td>
        <td>${p.markerPcs || 0}</td>
        <td>${p.gsm || 0}</td>
        <td>${p.dia || 0}</td>
        <td>${p.length || 0}</td>
        <td>${p.markerEfficiency || 0}${p.markerEfficiency ? "%" : ""}</td>
        <td>${p.bookingEfficiency || 0}${p.bookingEfficiency ? "%" : ""}</td>
        <td>${p.markerConsumption || 0}</td>
        <td>${p.bookingConsumption || 0}</td>
        <td>${p.saveOver || 0}</td>
        <td>${(p.remarks || "").toUpperCase()}</td>
      </tr>
    `;
  });
  tbody.innerHTML = html;
}

// ================= EXPORT PDF =================
window.exportReportPDF = function () {
  if (filteredData.length === 0) {
    showToast("APPLY FILTERS FIRST TO EXPORT", "error");
    return;
  }
  if (typeof window.jspdf === "undefined") {
    showToast("PDF LIBRARY LOADING...", "error");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape" });

  doc.setFontSize(16); doc.setTextColor(0, 0, 0);
  doc.text("GMS TEXTILES LTD", 148, 14, { align: "center" });
  doc.setFontSize(10);
  doc.text("TANSUTRAPUR, KALIAKAIR, GAZIPUR", 148, 20, { align: "center" });
  doc.setFontSize(12); doc.setTextColor(77, 138, 234);
  doc.text("MARKER REPORT", 148, 27, { align: "center" });
  doc.setFontSize(9); doc.setTextColor(120, 120, 120);
  doc.text("GENERATED: " + new Date().toLocaleString("en-US"), 14, 34);

  // Filter info line
  let filterInfo = [];
  if (document.getElementById("filterFromDate").value) filterInfo.push("FROM: " + document.getElementById("filterFromDate").value);
  if (document.getElementById("filterToDate").value) filterInfo.push("TO: " + document.getElementById("filterToDate").value);
  if (document.getElementById("filterFromMonth").value) filterInfo.push("FROM MONTH: " + document.getElementById("filterFromMonth").value);
  if (document.getElementById("filterToMonth").value) filterInfo.push("TO MONTH: " + document.getElementById("filterToMonth").value);
  if (filterInfo.length) {
    doc.setFontSize(8); doc.setTextColor(80, 80, 80);
    doc.text("FILTER: " + filterInfo.join(" | "), 14, 38);
  }

  const body = filteredData.map(p => [
    p.date || "",
    (p.month || "").toUpperCase(),
    (p.operatorName || "").toUpperCase(),
    (p.srFull || "").toUpperCase(),
    (p.buyerName || "").toUpperCase(),
    (p.styleNo || "").toUpperCase(),
    (p.itemName || "").toUpperCase(),
    (p.colour || "").toUpperCase(),
    (p.batch || "").toUpperCase(),
    (p.floor || "").toUpperCase(),
    (p.tableNo || "").toUpperCase(),
    (p.ratio || "").toUpperCase(),
    p.markerPcs || 0,
    p.gsm || 0,
    p.dia || 0,
    p.length || 0,
    (p.markerEfficiency || 0) + (p.markerEfficiency ? "%" : ""),
    (p.bookingEfficiency || 0) + (p.bookingEfficiency ? "%" : ""),
    p.markerConsumption || 0,
    p.bookingConsumption || 0,
    p.saveOver || 0,
    (p.remarks || "").toUpperCase()
  ]);

  doc.autoTable({
    head: [[
      "DATE", "MONTH", "NAME", "S/R", "BUYER", "STYLE", "ITEM", "COLOUR",
      "BATCH", "FLOOR", "TABLE", "RATIO", "MARKER PCS", "GSM", "DIA",
      "LENGTH", "MARKER EFF", "BOOKING EFF", "MARKER CONS",
      "BOOKING CONS", "SAVE/OVER", "REMARKS"
    ]],
    body: body,
    startY: 42,
    styles: {
      fontSize: 7,
      cellPadding: 1.5,
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      valign: "middle",
      overflow: "linebreak"
    },
    headStyles: {
      fillColor: [198, 224, 180],
      textColor: 0,
      fontStyle: "bold",
      fontSize: 7,
      halign: "center"
    },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    columnStyles: {
      0: { cellWidth: 16 },
      1: { cellWidth: 12 },
      2: { cellWidth: 16 },
      3: { cellWidth: 26 },
      4: { cellWidth: 18 },
      5: { cellWidth: 18 },
      6: { cellWidth: 15 },
      7: { cellWidth: 15 },
      8: { cellWidth: 14 },
      9: { cellWidth: 24 },
      10: { cellWidth: 14 },
      11: { cellWidth: 32 },
      12: { cellWidth: 12 },
      13: { cellWidth: 10 },
      14: { cellWidth: 12 },
      15: { cellWidth: 12 },
      16: { cellWidth: 16 },
      17: { cellWidth: 16 },
      18: { cellWidth: 16 },
      19: { cellWidth: 17 },
      20: { cellWidth: 14 },
      21: { cellWidth: 18 }
    },
    margin: { left: 5, right: 5 },
    tableWidth: "auto"
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text(`PAGE ${i} OF ${pageCount}`, 14, doc.internal.pageSize.height - 10);
  }

  doc.save(`marker-report-${new Date().toISOString().split("T")[0]}.pdf`);
};
