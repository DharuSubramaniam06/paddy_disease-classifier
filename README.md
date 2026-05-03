🌾 Paddy Leaf Disease Detection System

An AI-powered web application that detects and classifies paddy (rice) leaf diseases using deep learning. This project helps farmers and researchers quickly identify crop diseases and take timely action to improve yield.

🚀 Demo
Run locally: http://127.0.0.1:8000/docs
Interactive API via Swagger UI
📌 Features
📷 Upload paddy leaf images
🤖 Deep learning–based disease prediction
🌱 Supports multiple disease classes
⚡ FastAPI backend for high performance
📊 Returns prediction with confidence score
🔄 Easily extendable with new datasets
🧠 Model & Algorithms
🔍 Algorithms Used
Convolutional Neural Networks (CNNs) – for image feature extraction
Transfer Learning – using pretrained models like ResNet / EfficientNet
Softmax Classification – to predict disease classes
Cross-Entropy Loss – for training optimization
Adam Optimizer – for faster convergence
🤖 Why PyTorch?
Easy to debug and flexible
Dynamic computation graph
Better suited for research & experimentation
Strong support for pretrained models
🏗️ Tech Stack
Backend: FastAPI
Deep Learning: PyTorch
Image Processing: PIL, torchvision
Server: Uvicorn
📂 Project Structure
paddy/
│── backend/
│   │── main.py              # FastAPI app
│   │── predict.py           # Model loading & prediction
│   │── utils.py             # Image preprocessing
│   │── model/
│   │   └── best_model.pth   # Trained model
│
│── notebooks/               # Training notebooks
│── dataset/                 # Dataset (not included)
│── requirements.txt
│── README.md
⚙️ Installation & Setup
1️⃣ Clone the repository
git clone https://github.com/your-username/paddy-disease-detection.git
cd paddy-disease-detection/backend
2️⃣ Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate   # Windows
3️⃣ Install dependencies
pip install -r requirements.txt
4️⃣ Run the server
uvicorn main:app --reload
▶️ Usage
Open browser:
👉 http://127.0.0.1:8000/docs
Upload a paddy leaf image
Get prediction result:
{
  "disease": "blast",
  "confidence": 0.95
}
🧪 Model Details
Trained on paddy leaf disease dataset
Supports classes like:
Blast
Brown Spot
Tungro
Hispa
Leaf Streak
Healthy
Uses transfer learning for improved accuracy
📈 Future Enhancements
🌍 Tamil + English output support
📱 Mobile application
🌦️ Weather-based disease prediction
📊 Disease severity estimation
🛰️ Integration with satellite/agriculture data
