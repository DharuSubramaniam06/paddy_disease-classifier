import torch
import torch.nn as nn
import torch.nn.functional as F
import torchvision.transforms as T
from PIL import Image
import timm
import os
import io
# ── Paths ──────────────────────────────────────────────────────────────────
BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model", "best_model.pth")

VARIETIES = [
    "ADT 36", "ADT 43", "ADT 45", "ADT 53", "CO 51",
    "TRY 1",  "TRY 3",  "CR 1009", "IR 20",  "BPT 5204"
]

DISEASE_INFO = {
    "bacterial_leaf_blight"   : {"tamil": "பாக்டீரியா இலை கருகல்",    "severity": "High"},
    "bacterial_leaf_streak"   : {"tamil": "பாக்டீரியா இலை கோடு",      "severity": "Moderate"},
    "bacterial_panicle_blight": {"tamil": "பாக்டீரியா மணிக்கதிர் அழுகல்", "severity": "High"},
    "blast"                   : {"tamil": "கதிர் வெடிப்பு நோய்",       "severity": "Critical"},
    "brown_spot"              : {"tamil": "பழுப்பு புள்ளி நோய்",       "severity": "Moderate"},
    "dead_heart"              : {"tamil": "தண்டு துளைப்பான்",           "severity": "High"},
    "downy_mildew"            : {"tamil": "தூள் பூஞ்சை நோய்",          "severity": "Moderate"},
    "hispa"                   : {"tamil": "நெல் இலை பூச்சி",           "severity": "Moderate"},
    "normal"                  : {"tamil": "ஆரோக்கியமான பயிர்",         "severity": "None"},
    "tungro"                  : {"tamil": "டுங்க்ரோ வைரஸ்",            "severity": "Critical"},
}

TREATMENTS = {
    "bacterial_leaf_blight"   : ["Copper oxychloride 50 WP @ 2.5g/L", "Drain stagnant water immediately"],
    "bacterial_leaf_streak"   : ["Copper oxychloride 50 WP @ 2.5g/L", "Use disease-free seeds"],
    "bacterial_panicle_blight": ["Streptomycin + Tetracycline @ 0.3g/L", "Drain stagnant water"],
    "blast"                   : ["Tricyclazole 75 WP @ 0.6g/L", "Avoid excess nitrogen"],
    "brown_spot"              : ["Mancozeb 75 WP @ 2g/L", "Balanced fertilization"],
    "dead_heart"              : ["Cartap hydrochloride 50 SP @ 1g/L", "Use pheromone traps"],
    "downy_mildew"            : ["Metalaxyl 8% + Mancozeb 64% WP @ 2.5g/L", "Remove infected plants"],
    "hispa"                   : ["Chlorpyrifos 20 EC @ 2ml/L", "Clip affected leaves"],
    "normal"                  : ["No treatment needed", "Continue regular monitoring"],
    "tungro"                  : ["Imidacloprid 17.8 SL @ 0.3ml/L", "Remove infected plants"],
}

# ── Model Architecture ─────────────────────────────────────────────────────
class MetaMLP(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(2, 64), nn.BatchNorm1d(64), nn.ReLU(), nn.Dropout(0.2),
            nn.Linear(64, 32), nn.ReLU(),
        )
    def forward(self, x): return self.net(x)

class PaddyModel(nn.Module):
    def __init__(self, num_classes):
        super().__init__()
        self.backbone = timm.create_model(
            "efficientnet_b4", pretrained=False, num_classes=0, global_pool="avg"
        )
        img_dim = self.backbone.num_features
        self.meta_branch = MetaMLP()
        fused = img_dim + 32
        self.classifier = nn.Sequential(
            nn.Linear(fused, 512), nn.BatchNorm1d(512), nn.ReLU(), nn.Dropout(0.4),
            nn.Linear(512, 128),   nn.ReLU(),            nn.Dropout(0.2),
            nn.Linear(128, num_classes),
        )
    def forward(self, img, meta):
        return self.classifier(
            torch.cat([self.backbone(img), self.meta_branch(meta)], dim=1)
        )

# ── Load model at module level ─────────────────────────────────────────────
DEVICE          = torch.device("cuda" if torch.cuda.is_available() else "cpu")
DISEASE_CLASSES = []
MODEL           = None
IMAGE_SIZE      = 224

def _load_model():
    global MODEL, DISEASE_CLASSES, IMAGE_SIZE
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"Model not found at {MODEL_PATH}")

    checkpoint      = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    DISEASE_CLASSES = checkpoint.get("disease_classes", [])
    IMAGE_SIZE      = checkpoint.get("image_size", 224)
    NUM_CLASSES     = len(DISEASE_CLASSES)

    MODEL = PaddyModel(num_classes=NUM_CLASSES).to(DEVICE)
    MODEL.load_state_dict(checkpoint["model_state_dict"])
    MODEL.eval()
    print(f"Model loaded — {NUM_CLASSES} classes — device: {DEVICE}")

_load_model()

# ── predict_disease function (importable) ──────────────────────────────────
def predict_disease(image_bytes: bytes, variety: str = "ADT 45", age: int = 60) -> dict:
    """
    Args:
        image_bytes : raw image bytes (from file upload)
        variety     : paddy variety name
        age         : crop age in days

    Returns:
        dict with prediction results
    """
    # Image preprocessing
    img       = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    transform = T.Compose([
        T.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        T.ToTensor(),
        T.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    img_t = transform(img).unsqueeze(0).to(DEVICE)

    # Metadata
    variety_norm = VARIETIES.index(variety) / (len(VARIETIES)-1) if variety in VARIETIES else 0.5
    age_norm     = max(0.0, min(1.0, (age - 30) / 60.0))
    meta_t       = torch.tensor([[variety_norm, age_norm]], dtype=torch.float32).to(DEVICE)

    # Inference
    with torch.no_grad():
        out   = MODEL(img_t, meta_t)
        probs = F.softmax(out, dim=1)[0]
        conf, pred_idx = probs.max(dim=0)

    pred_class = DISEASE_CLASSES[pred_idx.item()]
    confidence = round(conf.item() * 100, 2)
    info       = DISEASE_INFO.get(pred_class, {"tamil": "", "severity": "Unknown"})

    all_probs = {
        DISEASE_CLASSES[i]: round(probs[i].item() * 100, 2)
        for i in range(len(DISEASE_CLASSES))
    }

    return {
        "predicted_disease" : pred_class,
        "tamil_name"        : info["tamil"],
        "confidence_pct"    : confidence,
        "severity"          : info["severity"],
        "is_healthy"        : pred_class == "normal",
        "treatments"        : TREATMENTS.get(pred_class, []),
        "input_metadata"    : {"variety": variety, "age_days": age},
        "all_probabilities" : dict(sorted(all_probs.items(), key=lambda x: -x[1])),
    }