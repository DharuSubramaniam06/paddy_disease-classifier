import os
import io
import shutil
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from predict import predict_disease
import uvicorn

# ── App ────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Paddy Disease Classifier API",
    description="Tamil Nadu Paddy Disease Detection — EfficientNetB4 + Metadata Fusion",
    version="1.0.0"
)

# ── CORS — allows frontend (React/HTML) to call this API ──────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # change to your frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Upload folder ──────────────────────────────────────────────────────────
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

ALLOWED_TYPES = ["image/jpeg", "image/png", "image/jpg"]
MAX_FILE_SIZE = 10 * 1024 * 1024   # 10 MB


# ── Routes ─────────────────────────────────────────────────────────────────

@app.get("/")
def home():
    return {
        "message"    : "Paddy Disease Classifier API is running",
        "version"    : "1.0.0",
        "docs"       : "/docs",
        "endpoints"  : {
            "predict" : "POST /predict — upload leaf image",
            "health"  : "GET  /health — check API status",
            "classes" : "GET  /classes — list all disease classes",
            "varieties": "GET /varieties — list paddy varieties",
        }
    }


@app.get("/health")
def health():
    return {
        "status" : "ok",
        "message": "API is healthy and model is loaded"
    }


@app.get("/classes")
def get_classes():
    from predict import DISEASE_CLASSES, DISEASE_INFO
    return {
        "total"  : len(DISEASE_CLASSES),
        "classes": [
            {
                "index"   : i,
                "name"    : cls,
                "tamil"   : DISEASE_INFO.get(cls, {}).get("tamil", ""),
                "severity": DISEASE_INFO.get(cls, {}).get("severity", ""),
            }
            for i, cls in enumerate(DISEASE_CLASSES)
        ]
    }


@app.get("/varieties")
def get_varieties():
    from predict import VARIETIES
    return {"varieties": VARIETIES}


@app.post("/predict")
async def predict(
    file   : UploadFile = File(...,          description="Paddy leaf image JPG or PNG"),
    variety: str        = Form("ADT 45",     description="Paddy variety eg ADT 45, CO 51"),
    age    : int        = Form(60,           description="Crop age in days between 30 and 120"),
):
    # ── Validate file type ─────────────────────────────────────────────────
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type '{file.content_type}'. Only JPG and PNG are allowed."
        )

    # ── Read file bytes ────────────────────────────────────────────────────
    contents = await file.read()

    # ── Validate file size ─────────────────────────────────────────────────
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File too large. Maximum allowed size is 10MB."
        )

    # ── Validate age range ─────────────────────────────────────────────────
    if not (10 <= age <= 120):
        raise HTTPException(
            status_code=400,
            detail="Crop age must be between 10 and 120 days."
        )

    # ── Save uploaded file ─────────────────────────────────────────────────
    safe_filename = f"{os.urandom(8).hex()}_{file.filename}"
    file_path     = os.path.join(UPLOAD_FOLDER, safe_filename)

    with open(file_path, "wb") as f:
        f.write(contents)

    # ── Run prediction ─────────────────────────────────────────────────────
    try:
        result = predict_disease(
            image_bytes = contents,
            variety     = variety,
            age         = age,
        )
    except Exception as e:
        # Clean up saved file if prediction fails
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )

    # ── Clean up uploaded file after prediction ────────────────────────────
    if os.path.exists(file_path):
        os.remove(file_path)

    # ── Return full response ───────────────────────────────────────────────
    return {
        "success"           : True,
        "filename"          : file.filename,
        "predicted_disease" : result["predicted_disease"],
        "tamil_name"        : result["tamil_name"],
        "confidence_pct"    : result["confidence_pct"],
        "severity"          : result["severity"],
        "is_healthy"        : result["is_healthy"],
        "treatments"        : result["treatments"],
        "input_metadata"    : result["input_metadata"],
        "all_probabilities" : result["all_probabilities"],
    }


# ── Run ────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)