# FootCheck

This project serves `best_dfu_model.keras` through a Flask API and a browser frontend.

## Run locally

1. Create and activate a Python virtual environment.
2. Install dependencies:

   ```powershell
   python -m pip install -r requirements.txt
   ```

3. Start the app:

   ```powershell
   python app.py
   ```

4. Open `http://127.0.0.1:5000` in a browser.

The model was trained with 224×224 RGB images and a sigmoid output. The API treats a probability of 0.5 or higher as `Ulcer`; otherwise it returns `Normal`.
