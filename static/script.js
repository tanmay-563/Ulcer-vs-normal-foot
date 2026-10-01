const dropZone = document.querySelector("#drop-zone");
const input = document.querySelector("#image-input");
const previewPanel = document.querySelector("#preview-panel");
const preview = document.querySelector("#preview");
const predictButton = document.querySelector("#predict-button");
const removeButton = document.querySelector("#remove-button");
const resultPanel = document.querySelector("#result-panel");
const resultLabel = document.querySelector("#result-label");
const resultIndicator = document.querySelector("#result-indicator");
const confidenceValue = document.querySelector("#confidence-value");
const confidenceBar = document.querySelector("#confidence-bar");
const errorMessage = document.querySelector("#error-message");

let selectedFile = null;

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove("hidden");
}

function clearError() {
  errorMessage.classList.add("hidden");
}

function selectFile(file) {
  clearError();
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showError("Please choose a JPG, PNG, or WEBP image.");
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showError("The image is too large. Please choose a file under 10 MB.");
    return;
  }
  selectedFile = file;
  preview.src = URL.createObjectURL(file);
  previewPanel.classList.remove("hidden");
  resultPanel.classList.add("hidden");
}

dropZone.addEventListener("click", () => input.click());
dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") input.click();
});
input.addEventListener("change", () => selectFile(input.files[0]));
["dragenter", "dragover"].forEach((eventName) => dropZone.addEventListener(eventName, (event) => {
  event.preventDefault();
  dropZone.classList.add("drag-over");
}));
["dragleave", "drop"].forEach((eventName) => dropZone.addEventListener(eventName, (event) => {
  event.preventDefault();
  dropZone.classList.remove("drag-over");
}));
dropZone.addEventListener("drop", (event) => selectFile(event.dataTransfer.files[0]));

removeButton.addEventListener("click", () => {
  selectedFile = null;
  input.value = "";
  preview.removeAttribute("src");
  previewPanel.classList.add("hidden");
  resultPanel.classList.add("hidden");
  clearError();
});

predictButton.addEventListener("click", async () => {
  if (!selectedFile) return;
  clearError();
  predictButton.disabled = true;
  predictButton.textContent = "Analyzing…";
  const formData = new FormData();
  formData.append("image", selectedFile);

  try {
    const response = await fetch("/api/predict", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Prediction failed.");

    const percentage = Math.round(data.confidence * 100);
    resultLabel.textContent = data.label;
    confidenceValue.textContent = `${percentage}%`;
    confidenceBar.style.width = `${percentage}%`;
    resultIndicator.classList.toggle("ulcer", data.is_ulcer);
    confidenceBar.classList.toggle("ulcer", data.is_ulcer);
    resultPanel.classList.remove("hidden");
  } catch (error) {
    showError(error.message);
  } finally {
    predictButton.disabled = false;
    predictButton.textContent = "Analyze image";
  }
});
