import io
import torch
import torchvision.transforms as T
from PIL import Image, UnidentifiedImageError


# ── Transform pipeline ─────────────────────────────────────────────────────
# Matches exactly what was used during training
TRANSFORM = T.Compose([
    T.Resize((224, 224)),
    T.ToTensor(),
    T.Normalize(
        mean=[0.485, 0.456, 0.406],   # ImageNet mean
        std =[0.229, 0.224, 0.225],   # ImageNet std
    )
])


def preprocess_image(image_source) -> torch.Tensor:
    """
    Preprocess a paddy leaf image for model inference.

    Args:
        image_source: can be any of:
                      - file path string  : "leaf.jpg"
                      - bytes             : raw image bytes from upload
                      - PIL Image         : already opened image

    Returns:
        torch.Tensor of shape (1, 3, 224, 224) ready for model input
    """
    try:
        # ── Handle different input types ───────────────────────────────────
        if isinstance(image_source, str):
            # File path
            img = Image.open(image_source).convert("RGB")

        elif isinstance(image_source, bytes):
            # Raw bytes from file upload
            img = Image.open(io.BytesIO(image_source)).convert("RGB")

        elif isinstance(image_source, Image.Image):
            # Already a PIL image
            img = image_source.convert("RGB")

        else:
            raise ValueError(
                f"Unsupported image source type: {type(image_source)}. "
                "Pass a file path, bytes, or PIL Image."
            )

        # ── Apply transforms ───────────────────────────────────────────────
        tensor = TRANSFORM(img)          # (3, 224, 224)
        tensor = tensor.unsqueeze(0)     # (1, 3, 224, 224)

        return tensor

    except UnidentifiedImageError:
        raise ValueError("Cannot identify image. Make sure it is a valid JPG or PNG file.")
    except Exception as e:
        raise ValueError(f"Image preprocessing failed: {str(e)}")


def validate_image(image_bytes: bytes) -> bool:
    """
    Check if bytes are a valid readable image.

    Args:
        image_bytes: raw bytes from file upload

    Returns:
        True if valid, raises ValueError if not
    """
    try:
        img = Image.open(io.BytesIO(image_bytes))
        img.verify()    # checks file integrity
        return True
    except Exception:
        raise ValueError("Invalid or corrupted image file.")


def get_image_info(image_bytes: bytes) -> dict:
    """
    Get basic info about the uploaded image.

    Args:
        image_bytes: raw bytes from file upload

    Returns:
        dict with width, height, format, mode
    """
    try:
        img = Image.open(io.BytesIO(image_bytes))
        return {
            "width"  : img.width,
            "height" : img.height,
            "format" : img.format,
            "mode"   : img.mode,
        }
    except Exception as e:
        raise ValueError(f"Could not read image info: {str(e)}")