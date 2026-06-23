/* =========================
   INDEX PAGE LOGIC (main.js)
========================= */

document.addEventListener("DOMContentLoaded", () => {

  const fileInput = document.getElementById("file");
  const analyzeBtn = document.getElementById("analyze");
  const pdfBtn = document.getElementById("downloadPdf");
  const ttsBtn = document.getElementById("tts");
  const clearResultBtn = document.getElementById("clearResult");

  const verdict = document.getElementById("verdict");
  const progress = document.getElementById("progress");
  const confidence = document.getElementById("confidence");
  const audio = document.getElementById("audio");
  const result = document.getElementById("result");
  const loader = document.getElementById("loader");
  const dropZone = document.getElementById("dropZone");
  const preview = document.getElementById("preview");
  const uploadText = document.getElementById("uploadText");

  let selectedFile = null;

  /* ---------- Upload Handling ---------- */
  dropZone.addEventListener("click", () => fileInput.click());

  fileInput.addEventListener("change", e => {
    if (e.target.files.length > 0) handleFile(e.target.files[0]);
  });

  dropZone.addEventListener("dragover", e => {
    e.preventDefault();
    dropZone.style.borderColor = "#2E7D32";
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.style.borderColor = "#4CAF50";
  });

  dropZone.addEventListener("drop", e => {
    e.preventDefault();
    handleFile(e.dataTransfer.files[0]);
  });

  function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      alert("❌ Please upload a valid image file");
      return;
    }

    selectedFile = file;
    analyzeBtn.disabled = false;
    pdfBtn.disabled = false;

    const reader = new FileReader();
    reader.onload = () => {
      preview.src = reader.result;
      preview.hidden = false;
      uploadText.hidden = true;
    };
    reader.readAsDataURL(file);
  }

  /* ---------- Analyze ---------- */
  analyzeBtn.addEventListener("click", async () => {
    if (!selectedFile) {
      alert("⚠️ Please upload an image first!");
      return;
    }

    loader.hidden = false;
    result.hidden = true;

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const res = await fetch("/api/analyze", { method: "POST", body: formData });
      if (!res.ok) throw new Error(await res.text());

      const data = await res.json();
      if (!data.analysis) throw new Error("Invalid server response");

      verdict.textContent = data.analysis.verdict;
      verdict.className = data.analysis.verdict.toLowerCase();

      const percent = Math.round(data.analysis.overall_score * 100);
      progress.style.width = percent + "%";
      progress.textContent = percent + "%";

      confidence.textContent = data.analysis.confidence;
      result.hidden = false;

      /* ---------- TTS (optional) ---------- */
      try {
        const ttsRes = await fetch("/api/speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ analysis: data.analysis })
        });

        if (ttsRes.ok) {
          const ttsData = await ttsRes.json();
          audio.src = ttsData.audio;
        }
      } catch {
        console.warn("TTS unavailable");
      }

    } catch (err) {
      console.error("Analysis error:", err);
      alert("❌ Analysis failed. Please try another image.");
    } finally {
      loader.hidden = true;
    }
  });

  /* ---------- Play TTS ---------- */
  ttsBtn.addEventListener("click", () => {
    if (audio.src) {
      audio.currentTime = 0;
      audio.play();
    } else {
      alert("No audio available");
    }
  });

  /* ---------- PDF Download ---------- */
 pdfBtn.addEventListener("click", () => {

  if (!selectedFile || !preview.src) {
    alert("⚠️ Please upload an image first!");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20; // margin
  let yPos = margin;

  // ---------- Page Border ----------
  doc.setDrawColor(44, 62, 80); // dark blue border
  doc.setLineWidth(1.5);
  doc.rect(5, 5, pageWidth - 10, pageHeight - 10); // border with 5pt padding

  // ---------- Header ----------
  doc.setFillColor(44, 62, 80); // dark blue
  doc.rect(0, 0, pageWidth, 40, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text("AI Image Authenticity Report", pageWidth / 2, 25, { align: "center" });

  // ---------- Date ----------
  const today = new Date();
  const dateStr = today.toLocaleDateString() + " " + today.toLocaleTimeString();
  doc.setFontSize(10);
  doc.text(`Date: ${dateStr}`, pageWidth - margin, 15, { align: "right" });

  yPos = 50;

  // ---------- Analysis Details Box ----------
  doc.setFillColor(236, 240, 241); // light gray
  doc.setDrawColor(44, 62, 80); // dark blue border for box
  doc.rect(margin, yPos, pageWidth - margin * 2, 50, "FD"); // Fill + Draw

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  doc.text(`Filename: ${selectedFile.name}`, margin + 5, yPos + 15);
  doc.text(`Verdict: ${verdict.textContent}`, margin + 5, yPos + 25);
  doc.text(`Score: ${progress.textContent}`, margin + 5, yPos + 35);
  doc.text(`Confidence: ${confidence.textContent}%`, margin + 5, yPos + 45);
  yPos += 60;

  // ---------- Image Section ----------
  const imgProps = doc.getImageProperties(preview.src);
  let imgWidth = pageWidth - margin * 2;
  let imgHeight = (imgProps.height * imgWidth) / imgProps.width;

  const availableHeight = pageHeight - yPos - margin - 20;
  if (imgHeight > availableHeight) {
    imgHeight = availableHeight;
    imgWidth = (imgProps.width * imgHeight) / imgProps.height;
  }

  const xImg = (pageWidth - imgWidth) / 2;
  doc.setDrawColor(44, 62, 80); // dark blue frame
  doc.setLineWidth(0.8);
  doc.rect(xImg - 2, yPos - 2, imgWidth + 4, imgHeight + 4); // frame around image
  doc.addImage(preview.src, "JPEG", xImg, yPos, imgWidth, imgHeight);
  yPos += imgHeight + 20;

  // ---------- Footer ----------
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text("©  AI Image Forgery Detection|  image analysis result report", pageWidth / 2, pageHeight - 10, { align: "center" });

  // ---------- Save PDF ----------
  doc.save("AI_Analysis_Report.pdf");
});

  /* ---------- Clear Result ---------- */
  clearResultBtn.addEventListener("click", () => {
    selectedFile = null;
    fileInput.value = "";
    preview.hidden = true;
    uploadText.hidden = false;
    analyzeBtn.disabled = true;
    pdfBtn.disabled = true;
    result.hidden = true;
    progress.style.width = "0%";
    progress.textContent = "0%";
    verdict.textContent = "";
    confidence.textContent = "";
    audio.src = "";
  });

});
