
import json
from pathlib import Path

import numpy as np
import pandas as pd

from catboost import CatBoostClassifier
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    classification_report,
    confusion_matrix
)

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

    # Extract complaint date features
    date = pd.to_datetime(X.pop("complaint_date"), errors="coerce")
    X["complaint_day"] = date.dt.day
    X["complaint_month"] = date.dt.month
    X["complaint_weekday"] = date.dt.day_of_week

    # Extract complaint hour
    time = pd.to_datetime(
        X.pop("complaint_time"),
        format="%H:%M:%S",
        errors="coerce"
    )
    X["complaint_hour"] = time.dt.hour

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

    numeric_columns = [
        "complaint_day",
        "complaint_month",
        "complaint_weekday",
        "complaint_hour"
    ]

    for column in numeric_columns:
        X[column] = X[column].fillna(-1)

    return X, categorical_columns


print("\n========== CATBOOST CLASSIFICATION TRAINING ==========")

X_train, categorical_columns = prepare_features(train)
X_val, _ = prepare_features(val)

y_train = train["complaint_type"].astype(str)
y_val = val["complaint_type"].astype(str)

categorical_indices = [
    X_train.columns.get_loc(column)
    for column in categorical_columns
]

print("Training records:", len(X_train))
print("Validation records:", len(X_val))
print("Features:", list(X_train.columns))
print("Training CatBoost model...")

model = CatBoostClassifier(
    iterations=100,
    depth=4,
    learning_rate=0.15,
    loss_function="MultiClass",
    eval_metric="MultiClass",
    auto_class_weights="SqrtBalanced",
    random_seed=42,
    verbose=20,
    allow_writing_files=False,
    thread_count=4,
    task_type="CPU"
)

model.fit(
    X_train,
    y_train,
    cat_features=categorical_indices,
    eval_set=(X_val, y_val),
    early_stopping_rounds=80,
    verbose=100
)

print("\n========== VALIDATION EVALUATION ==========")

predictions = model.predict(X_val).reshape(-1).astype(str)

accuracy = accuracy_score(y_val, predictions)
macro_f1 = f1_score(
    y_val,
    predictions,
    average="macro",
    zero_division=0
)

print(f"\nAccuracy: {accuracy:.4f}")
print(f"Macro F1: {macro_f1:.4f}")

report = classification_report(
    y_val,
    predictions,
    zero_division=0
)

print("\nClassification Report:")
print(report)

labels = sorted(y_train.unique())

print("\nConfusion Matrix:")
print(confusion_matrix(y_val, predictions, labels=labels))

model_dir = Path(__file__).resolve().parent / "models"
model_dir.mkdir(parents=True, exist_ok=True)

model_path = model_dir / "complaint_classifier_catboost.cbm"
metrics_path = model_dir / "complaint_classifier_catboost_metrics.json"

model.save_model(str(model_path))

metrics = {
    "model": "CatBoostClassifier",
    "training_records": int(len(X_train)),
    "validation_records": int(len(X_val)),
    "accuracy": float(accuracy),
    "macro_f1": float(macro_f1),
    "best_iteration": int(model.get_best_iteration()),
    "classification_report": classification_report(
        y_val,
        predictions,
        output_dict=True,
        zero_division=0
    )
}

with open(metrics_path, "w", encoding="utf-8") as file:
    json.dump(metrics, file, indent=4)

print("\nCatBoost model saved:", model_path)
print("Metrics saved:", metrics_path)
print("\n========== CATBOOST TRAINING COMPLETED ==========")
