import os
import base64
import tempfile
import logging
from datetime import datetime, timezone
from io import BytesIO

from flask import Flask, request, jsonify, render_template, send_file
from PIL import Image, ExifTags
import cv2
import numpy as np
from pymongo import MongoClient
import pyttsx3

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

# ================= BASIC CONFIG =================
app = Flask(__name__)
logging.basicConfig(level=logging.INFO)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "static", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {"jpg","webp" ,"jpeg", "jfif", "png"}

# ================= MONGODB =================
from pymongo import MongoClient

# ================= MONGODB =================
try:
    client = MongoClient("mongodb://localhost:27017", serverSelectionTimeoutMS=3000)

    # Force connection check
    client.server_info()

    print("✅ MongoDB Connected Successfully")

    db = client["mca_image_ai"]
    collection = db["analysis_history"]

except Exception as e:
    print("❌ MongoDB Connection Failed:", e)

# ================= HELPERS =================
def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


# ================= IMAGE ANALYSIS =================
def analyze_image_metadata(file):
    result = {
        "verdict": "Authentic",
        "overall_score": 0.92,
        "confidence": 92,
        "reasons": []
    }

    try:
        file.seek(0)
        image = Image.open(file)
        exif = image.getexif()

        if exif:
            metadata = {ExifTags.TAGS.get(k, k): v for k, v in exif.items()}
            if "Software" in metadata:
                result.update({
                    "verdict": "Forged",
                    "overall_score": 0.45,
                    "confidence": 80,
                    "reasons": ["Image editing software detected in metadata"]
                })

    except Exception as e:
        result.update({
            "verdict": "Error",
            "overall_score": 0.0,
            "confidence": 0,
            "reasons": [str(e)]
        })

    return result


# ================= TEXT TO SPEECH =================
def generate_tts_audio(text):
    try:
        engine = pyttsx3.init("sapi5")  # Windows safe
        engine.setProperty("rate", 150)

        fd, wav_path = tempfile.mkstemp(suffix=".wav")
        os.close(fd)

        engine.save_to_file(text, wav_path)
        engine.runAndWait()
        engine.stop()

        with open(wav_path, "rb") as f:
            audio_base64 = base64.b64encode(f.read()).decode()

        os.remove(wav_path)
        return f"data:audio/wav;base64,{audio_base64}"

    except Exception as e:
        logging.error("TTS error", exc_info=e)
        return None


# ================= PDF REPORT =================
def generate_pdf_report(data):
    fd, pdf_path = tempfile.mkstemp(suffix=".pdf")
    os.close(fd)

    c = canvas.Canvas(pdf_path, pagesize=A4)
    width, height = A4

    c.setFont("Helvetica-Bold", 18)
    c.drawString(50, height - 50, "Image Authenticity Analysis Report")

    c.setFont("Helvetica", 12)
    y = height - 100

    lines = [
        f"Image Name: {data['filename']}",
        f"Verdict: {data['analysis']['verdict']}",
        f"Score: {data['analysis']['overall_score'] * 100:.1f}%",
        f"Confidence: {data['analysis']['confidence']}%",
        "Reasons:"
    ]

    for line in lines:
        c.drawString(50, y, line)
        y -= 25

    for reason in data["analysis"].get("reasons", []):
        c.drawString(70, y, f"- {reason}")
        y -= 20

    c.drawString(50, y - 20, f"Generated on: {datetime.now().strftime('%d-%m-%Y %H:%M')}")

    c.showPage()
    c.save()

    return pdf_path


# ================= ROUTES =================
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/history")
def history_page():
    return render_template("history.html")


@app.route("/api/analyze", methods=["POST"])
def analyze():
    file = request.files.get("file")

    if not file or not allowed_file(file.filename):
        return jsonify({"error": "Invalid image file"}), 400

    filename = datetime.now().strftime("%Y%m%d%H%M%S_") + file.filename
    save_path = os.path.join(UPLOAD_DIR, filename)
    file.save(save_path)

    # Validate image
    with open(save_path, "rb") as f:
        buf = BytesIO(f.read())
    if cv2.imdecode(np.frombuffer(buf.getvalue(), np.uint8), 1) is None:
        return jsonify({"error": "Corrupted image"}), 400

    with open(save_path, "rb") as f:
        analysis = analyze_image_metadata(f)

    doc = {
        "filename": filename,
        "analysis": analysis,
        "image_url": f"/static/uploads/{filename}",
        "time": datetime.now(timezone.utc)
    }
    collection.insert_one(doc)

    return jsonify({"analysis": analysis})


@app.route("/api/speech", methods=["POST"])
def speech():
    analysis = request.json.get("analysis")
    if not analysis:
        return jsonify({"success": False}), 400

    text = (
        f"The verdict is {analysis['verdict']}. "
        f"Confidence is {analysis['confidence']} percent."
    )

    audio = generate_tts_audio(text)
    if not audio:
        return jsonify({"success": False}), 500

    return jsonify({"success": True, "audio": audio})


@app.route("/api/report", methods=["POST"])
def report():
    data = request.json
    pdf_path = generate_pdf_report(data)
    return send_file(pdf_path, as_attachment=True, download_name="analysis_report.pdf")


@app.route("/api/history")
def history():
    records = list(collection.find({}, {"_id": 0}).sort("time", -1))
    return jsonify(records)


@app.route("/api/clear_history", methods=["POST"])
def clear_history():
    collection.delete_many({})
    return jsonify({"status": "success"})



# ================= RUN =================
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=False)