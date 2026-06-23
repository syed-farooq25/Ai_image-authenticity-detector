/* =========================
   HISTORY PAGE LOGIC
========================= */

document.addEventListener("DOMContentLoaded", async () => {

  const historyGrid = document.getElementById("historyGrid");
  const emptyMsg = document.getElementById("emptyMsg");
  const clearBtn = document.getElementById("clearHistory");

  if (!historyGrid) return;

  try {
    const res = await fetch("/api/history");
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      emptyMsg.hidden = false;
      return;
    }

    emptyMsg.hidden = true;
    historyGrid.innerHTML = "";

    data.forEach(item => {
      const verdict = item.analysis.verdict;
      const score = Math.round(item.analysis.overall_score * 100);
      const confidence = item.analysis.confidence;
      const img = item.image_url;
      const time = new Date(item.time).toLocaleString();

      const card = document.createElement("div");
      card.className = "history-card";

      card.innerHTML = `
        <img src="${img}" class="history-img">
        <h3 class="${verdict === 'Authentic' ? 'authentic' : 'forged'}">
          ${verdict}
        </h3>
        <p>Score: <b>${score}%</b></p>
        <p>Confidence: <b>${confidence}%</b></p>
        <small>${time}</small>
      `;

      historyGrid.appendChild(card);
    });

  } catch (err) {
    console.error("History load error:", err);
    emptyMsg.hidden = false;
  }

  /* Clear history */
  clearBtn.addEventListener("click", async () => {

    if (!confirm("⚠️ Clear all analysis history?")) return;

    try {
      const res = await fetch("/api/clear_history", { method: "POST" });
      if (!res.ok) throw new Error("Failed");

      historyGrid.innerHTML = "";
      emptyMsg.hidden = false;

      alert("✅ History cleared successfully");

    } catch (err) {
      console.error(err);
      alert("❌ Failed to clear history");
    }
  });

});
