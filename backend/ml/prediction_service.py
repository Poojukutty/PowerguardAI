
from pathlib import Path
from datetime import datetime


from .sla_engine import assess_deadline


MODEL_DIR = Path(__file__).resolve().parent / "models"


def load_model(model_class, filename):
    """Load a model only when its approved model file is available."""
    model_path = MODEL_DIR / filename

    if not model_path.exists():
        print(f"ML model unavailable: {filename}")
        return None

    try:
        model = model_class()
        model.load_model(str(model_path))
        print(f"ML model loaded: {filename}")
        return model
    except Exception as error:
        print(f"Could not load {filename}: {error}")
        return None



# Load heavy ML libraries only when approved model files exist.
MODEL_FILES = [
    MODEL_DIR / "complaint_classifier_catboost.cbm",
    MODEL_DIR / "office_predictor_catboost.cbm",
    MODEL_DIR / "resolution_time_catboost.cbm"
]

complaint_model = None
office_model = None
resolution_model = None
pd = None

MODELS_AVAILABLE = all(
    model_file.exists() for model_file in MODEL_FILES
)

if MODELS_AVAILABLE:
    try:
        import pandas as pd
        from catboost import CatBoostClassifier, CatBoostRegressor

        complaint_model = load_model(
            CatBoostClassifier,
            "complaint_classifier_catboost.cbm"
        )

        office_model = load_model(
            CatBoostClassifier,
            "office_predictor_catboost.cbm"
        )

        resolution_model = load_model(
            CatBoostRegressor,
            "resolution_time_catboost.cbm"
        )

        MODELS_AVAILABLE = all([
            complaint_model is not None,
            office_model is not None,
            resolution_model is not None
        ])

    except Exception as error:
        print("ML libraries unavailable:", error)
        MODELS_AVAILABLE = False


SAFETY_KEYWORDS = [
    "electric shock",
    "sparking",
    "spark",
    "fallen wire",
    "live wire",
    "fire",
    "burning smell",
    "short circuit",
    "electricity accident"
]


def predict_complaint(data):
    now = datetime.now()

    # Safety detection works independently of ML models.
    description = str(data.get("description", "")).lower()

    safety_issue = any(
        keyword in description
        for keyword in SAFETY_KEYWORDS
    )

    # Assess SLA independently of ML model availability.
    complaint_type = str(
        data.get("complaint_type")
        or data.get("complaintType")
        or ""
    ).strip().lower()

    rule_code = None

    if complaint_type in ("billing issue", "billing matters"):
        rule_code = "billing"

    sla_assessment = assess_deadline(
        complaint_datetime=now,
        rule_code=rule_code,
        safety_urgent=safety_issue
    )

    # Never create artificial predictions when models are unavailable.
   
    if not MODELS_AVAILABLE:
        # Safe rule-based fallback. This is NOT an ML prediction.
        description_text = description

        category_rules = {
            "Power Supply Issue": [
                "power cut", "no power", "no electricity",
                "power failure", "outage"
            ],
            "Voltage Issue": [
                "low voltage", "high voltage", "voltage fluctuation",
                "fluctuation"
            ],
            "Billing Issue": [
                "wrong bill", "high bill", "billing",
                "overcharge", "bill amount"
            ],
            "Meter Issue": [
                "meter", "meter not working", "meter reading"
            ],
            "Electrical Safety Issue": SAFETY_KEYWORDS
        }

        supplied_type = str(
            data.get("complaint_type")
            or data.get("complaintType")
            or ""
        ).strip()

        detected_category = None

        if safety_issue:
            detected_category = "Electrical Safety Issue"
        elif supplied_type:
            detected_category = supplied_type
        else:
            for category, keywords in category_rules.items():
                if any(word in description_text for word in keywords):
                    detected_category = category
                    break

        return {
            "predicted_category": detected_category,
            "category_confidence": None,
            "suggested_office": OFFICE_RULES.get(
    detected_category, "Consumer Grievance Cell"
),
            "office_confidence": None,
            "estimated_resolution_hours": None,
            "estimated_resolution_days": None,
            "safety_priority": (
                "CRITICAL" if safety_issue else "NORMAL"
            ),
            "deadline_risk": sla_assessment["sla_status"],
            "sla_deadline": sla_assessment["deadline"],
            "sla_message": sla_assessment["message"],
            "sla_priority": (
                "URGENT" if safety_issue
                else sla_assessment["priority"]
            ),
            "reason": (
                "Urgent electrical safety keywords detected. "
                "Immediate officer review required."
                if safety_issue
                else "Rule-based category guidance only. "
                     "Trained ML models are unavailable. "
                     "Officer verification required."
            ),
            "model_type": "Rule-based fallback (not ML)",
            "is_demo": False,
            "metadata_complete": False,
            "review_required": True
        }


    # Features used by the trained official-dataset models.
    common_features = {
        "source": "Website",
        "circle_name": "Unknown",
        "division_name": "Unknown",
        "sub_division_name": "Unknown",
        "section_name": "Unknown",
        "segment_rural_urban": "Unknown",
        "category": "Unknown",
        "complaint_day": now.day,
        "complaint_month": now.month,
        "complaint_weekday": now.weekday(),
        "complaint_hour": now.hour
    }

    classifier_input = pd.DataFrame([common_features])

    # Complaint classification.
    predicted_category = str(
        complaint_model.predict(classifier_input)[0][0]
    )

    category_probabilities = complaint_model.predict_proba(
        classifier_input
    )[0]

    category_confidence = float(max(category_probabilities))

    # Resolving-office prediction.
    office_input = pd.DataFrame([common_features])

    predicted_office = str(
        office_model.predict(office_input)[0][0]
    )

    office_probabilities = office_model.predict_proba(
        office_input
    )[0]

    office_confidence = float(max(office_probabilities))

    # Resolution-time prediction.
    resolution_features = {
        "source": "Website",
        "circle_name": "Unknown",
        "division_name": "Unknown",
        "sub_division_name": "Unknown",
        "section_name": "Unknown",
        "segment_rural_urban": "Unknown",
        "category": "Unknown",
        "complaint_type": predicted_category,
        "month": now.month,
        "day": now.day,
        "day_of_week": now.weekday(),
        "hour": now.hour,
        "minute": now.minute
    }

    resolution_input = pd.DataFrame([resolution_features])

    estimated_hours = float(
        resolution_model.predict(resolution_input)[0]
    )

    estimated_hours = max(0.0, estimated_hours)

    return {
        "predicted_category": predicted_category,
        "category_confidence": round(
            category_confidence * 100, 2
        ),
        "suggested_office": predicted_office,
        "office_confidence": round(
            office_confidence * 100, 2
        ),
        "estimated_resolution_hours": round(
            estimated_hours, 2
        ),
        "estimated_resolution_days": round(
            estimated_hours / 24, 2
        ),
        "safety_priority": (
            "CRITICAL" if safety_issue else "NORMAL"
        ),
        "deadline_risk": sla_assessment["sla_status"],
        "sla_deadline": sla_assessment["deadline"],
        "sla_message": sla_assessment["message"],
        "sla_priority": sla_assessment["priority"],
        "reason": (
            "Potential electrical safety keywords detected"
            if safety_issue
            else "Predictions generated using trained "
                 "official-dataset models"
        ),
        "model_type": "CatBoost ML models",
        "is_demo": False,
        "metadata_complete": False,
        "review_required": True
    }
