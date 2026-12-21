
from pathlib import Path

import numpy as np
from flask import Flask, jsonify, render_template, request
from PIL import Image, UnidentifiedImageError
from tensorflow.keras.models import load_model


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "best_dfu_model.keras"

IMAGE_SIZE = (224, 224)
MAX_FILE_SIZE = 10 * 1024 * 1024

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_FILE_SIZE

model = None


def get_model():
    global model

    if model is None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"Model not found at {MODEL_PATH}")

        model = load_model(MODEL_PATH)

    return model


def prepare_image(image: Image.Image) -> np.ndarray:
    image = image.convert("RGB")
    image = image.resize(IMAGE_SIZE)

    image_array = np.asarray(image, dtype=np.float32)
    return np.expand_dims(image_array, axis=0)


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/predict")
def predict():
    uploaded_file = request.files.get("image")

    if uploaded_file is None or not uploaded_file.filename:
        return jsonify({
            "error": "Please select an image to analyze."
        }), 400

    try:
        image = Image.open(uploaded_file.stream)
        image.load()

    except (UnidentifiedImageError, OSError):
        return jsonify({
            "error": "The selected file is not a valid image."
        }), 400

    try:
        prediction = get_model().predict(
            prepare_image(image),
            verbose=0
        )

        probability = float(np.asarray(prediction).reshape(-1)[0])

    except (FileNotFoundError, OSError, ValueError, RuntimeError) as error:
        app.logger.exception("Prediction failed")

        return jsonify({
            "error": f"Prediction could not be completed: {error}"
        }), 500

    probability = min(max(probability, 0.0), 1.0)

    is_ulcer = probability >= 0.5

    ulcer_confidence = (
        probability if is_ulcer else 1.0 - probability
    )

    return jsonify({
        "label": "Diabetic Foot Found" if is_ulcer else "Normal",
        "is_ulcer": is_ulcer,
        "ulcer_probability": round(probability, 4),
        "confidence": round(ulcer_confidence, 4)
    })


@app.errorhandler(413)
def file_too_large(_error):
    return jsonify({
        "error": "The image is too large. Please choose a file under 10 MB."
    }), 413


if __name__ == "__main__":
    app.run(debug=True)
