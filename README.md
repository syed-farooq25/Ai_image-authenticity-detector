# AI Image Authenticity Detector

A Flask-based web application that analyzes an uploaded image and predicts whether it is **AI-generated** or **authentic**. The model is trained on a custom image dataset, and the result is shown through a simple web interface.

## Features

- Upload an image through the browser
- Get an authenticity prediction: AI-generated or authentic
- Model trained on a custom image dataset
- Simple, easy-to-use web interface built with Flask

## Tech Stack

- Python
- Flask
- HTML / CSS (Flask templates)
- Machine learning model trained on a custom dataset

## Project Structure

```
Ai_image-authenticity-detector/
├── app.py              # Flask app: handles image uploads and predictions
├── requirements.txt    # Python dependencies
├── dataset/            # Custom image dataset used for training
├── templates/          # HTML pages
└── static/             # CSS and static files
```

## How It Works

1. The user uploads an image on the web page.
2. The app processes the image.
3. The trained model predicts whether the image is AI-generated or authentic.
4. The result is shown on the page.

## How to Run

```bash
# 1. Clone the repository
git clone https://github.com/syed-farooq25/Ai_image-authenticity-detector.git
cd Ai_image-authenticity-detector

# 2. Install dependencies
pip install -r requirements.txt

# 3. Start the app
python app.py
```

Then open the address shown in the terminal (usually `http://127.0.0.1:5000`) in your browser.

## Author

**Syed Farooq**
GitHub: [syed-farooq25](https://github.com/syed-farooq25)
