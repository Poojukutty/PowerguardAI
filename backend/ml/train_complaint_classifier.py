
import json
from pathlib import Path

import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.linear_model import SGDClassifier
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    classification_report,
    confusion_matrix
)

# Import the existing official dataset loader.
# This loads only training and validation data.
from load_dataset import train, val


def prepare_features(df):
    X = df[
        [
            "source",
            "complaint_date",
            "complaint_time",
            "circle_name",
            "division_name",
            "sub_division_name",
            "section_name",
            "segment_rural_urban",
            "category"
        ]
    ].copy()

    # Extract date and time information
    X["complaint_date"] = pd.to_datetime(
        X["complaint_date"], errors="coerce"
    )

    X["complaint_time"] = pd.to_datetime(
        X["complaint_time"], format="%H:%M:%S", errors="coerce"
    )

    X["complaint_hour"] = X["complaint_time"].dt.hour
    X["complaint_day"] = X["complaint_date"].dt.day
    X["complaint_month"] = X["complaint_date"].dt.month
    X["complaint_weekday"] = X["complaint_date"].dt.dayofweek

    X = X.drop(columns=["complaint_date", "complaint_time"])

    categorical_columns = [
        "source",
        "circle_name",
        "division_name",
        "sub_division_name",
        "section_name",
        "segment_rural_urban",
        "category"
    ]

    for column in categorical_columns:
        X[column] = X[column].fillna("Unknown").astype(str)

    return X


print("\n========== COMPLAINT CLASSIFICATION TRAINING ==========")

# Prepare official training and validation data
X_train = prepare_features(train)
X_val = prepare_features(val)

y_train = train["complaint_type"].astype(str)
y_val = val["complaint_type"].astype(str)

categorical_columns = [
    "source",
    "circle_name",
    "division_name",
    "sub_division_name",
    "section_name",
    "segment_rural_urban",
    "category"
]

numeric_columns = [
    "complaint_hour",
    "complaint_day",
    "complaint_month",
    "complaint_weekday"
]

preprocessor = ColumnTransformer(
    transformers=[
        (
            "categorical",
            OneHotEncoder(
                handle_unknown="ignore",
                min_frequency=20
            ),
            categorical_columns
        ),
        ("numeric", "passthrough", numeric_columns)
    ]
)

classifier = SGDClassifier(
    loss="log_loss",
    class_weight="balanced",
    max_iter=25,
    tol=0.001,
    random_state=42
)

model = Pipeline(
    steps=[
        ("preprocessor", preprocessor),
        ("classifier", classifier)
    ]
)

print("Training records:", len(X_train))
print("Validation records:", len(X_val))
print("Training model...")

model.fit(X_train, y_train)

print("\nEvaluating on official validation data...")

predictions = model.predict(X_val)

accuracy = accuracy_score(y_val, predictions)
macro_f1 = f1_score(
    y_val,
    predictions,
    average="macro",
    zero_division=0
)

print("\n========== ACTUAL MODEL PERFORMANCE ==========")
print(f"Accuracy: {accuracy:.4f}")
print(f"Macro F1: {macro_f1:.4f}")

print("\nClassification Report:")
print(
    classification_report(
        y_val,
        predictions,
        zero_division=0
    )
)

print("\nConfusion Matrix:")
print(
    confusion_matrix(
        y_val,
        predictions,
        labels=sorted(y_train.unique())
    )
)

# Save trained model and actual evaluation results
model_dir = Path(__file__).resolve().parent / "models"
model_dir.mkdir(parents=True, exist_ok=True)

joblib.dump(
    model,
    model_dir / "complaint_classifier.joblib"
)

metrics = {
    "model": "SGDClassifier",
    "training_records": int(len(X_train)),
    "validation_records": int(len(X_val)),
    "accuracy": float(accuracy),
    "macro_f1": float(macro_f1),
    "classification_report": classification_report(
        y_val,
        predictions,
        output_dict=True,
        zero_division=0
    )
}

with open(
    model_dir / "complaint_classifier_metrics.json",
    "w",
    encoding="utf-8"
) as file:
    json.dump(metrics, file, indent=4)

print("\nModel saved successfully.")
print("Location:", model_dir)
print("========== TRAINING COMPLETED ==========")
