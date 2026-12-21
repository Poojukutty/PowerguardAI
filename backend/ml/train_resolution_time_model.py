
import os
import json
import numpy as np
import pandas as pd

from catboost import CatBoostRegressor
from sklearn.metrics import (
    mean_absolute_error,
    median_absolute_error,
    mean_squared_error,
    r2_score
)
from load_dataset import train, val


# --------------------------------------------------
# 1. CONFIGURATION
# --------------------------------------------------

MODEL_DIR = os.path.join("ml", "models")
os.makedirs(MODEL_DIR, exist_ok=True)

MODEL_PATH = os.path.join(
    MODEL_DIR, "resolution_time_catboost.cbm"
)

METRICS_PATH = os.path.join(
    MODEL_DIR, "resolution_time_metrics.json"
)

CATEGORICAL_FEATURES = [
    "source",
    "circle_name",
    "division_name",
    "sub_division_name",
    "section_name",
    "segment_rural_urban",
    "category",
    "complaint_type"
]

NUMERICAL_FEATURES = [
    "month",
    "day",
    "day_of_week",
    "hour",
    "minute"
]

FEATURES = CATEGORICAL_FEATURES + NUMERICAL_FEATURES


# --------------------------------------------------
# 2. PREPARE DATA
# --------------------------------------------------

def prepare_data(data):

    df = data[
        data["complaint_status"] == "Notification Closed"
    ].copy()

    df["complaint_date"] = pd.to_datetime(
        df["complaint_date"]
    )

    complaint_datetime = pd.to_datetime(
        df["complaint_date"].dt.strftime("%Y-%m-%d")
        + " "
        + df["complaint_time"].astype(str),
        errors="coerce"
    )

    completion_datetime = pd.to_datetime(
        df["completion_by_date"].astype(str)
        + " "
        + df["completion_time"].astype(str),
        errors="coerce"
    )

    df["duration_hours"] = (
        completion_datetime - complaint_datetime
    ).dt.total_seconds() / 3600

    # Remove missing and invalid durations
    df = df[
        df["duration_hours"].notna()
        & (df["duration_hours"] >= 0)
    ].copy()

    # Extract complaint-time features
    df["month"] = df["complaint_date"].dt.month
    df["day"] = df["complaint_date"].dt.day
    df["day_of_week"] = df["complaint_date"].dt.dayofweek

    complaint_time = pd.to_datetime(
        df["complaint_time"],
        format="%H:%M:%S",
        errors="coerce"
    )

    df["hour"] = complaint_time.dt.hour
    df["minute"] = complaint_time.dt.minute

    # Clean categorical columns
    for col in CATEGORICAL_FEATURES:
        df[col] = (
            df[col]
            .fillna("Unknown")
            .astype(str)
        )

    df = df.dropna(subset=NUMERICAL_FEATURES)

    X = df[FEATURES]
    y = np.log1p(df["duration_hours"])

    return X, y, df["duration_hours"]


# --------------------------------------------------
# 3. LOAD OFFICIAL TRAIN / VALIDATION DATA
# --------------------------------------------------

print("\nPreparing official training data...")

X_train, y_train, train_hours = prepare_data(train)

print("Training records:", len(X_train))

print("\nPreparing official validation data...")

X_val, y_val, val_hours = prepare_data(val)

print("Validation records:", len(X_val))


# --------------------------------------------------
# 4. TRAIN CATBOOST REGRESSOR
# --------------------------------------------------

print("\nTraining Resolution Time Prediction Model...")

model = CatBoostRegressor(
    iterations=400,
    depth=6,
    learning_rate=0.1,
    loss_function="RMSE",
    eval_metric="RMSE",
    random_seed=42,
    verbose=50,
    early_stopping_rounds=40,
    thread_count=4,
    allow_writing_files=False
)

model.fit(
    X_train,
    y_train,
    cat_features=CATEGORICAL_FEATURES,
    eval_set=(X_val, y_val),
    use_best_model=True
)


# --------------------------------------------------
# 5. VALIDATION PREDICTIONS
# --------------------------------------------------

predicted_log = model.predict(X_val)

predicted_hours = np.maximum(
    np.expm1(predicted_log),
    0
)

actual_hours = val_hours.to_numpy()

mae = mean_absolute_error(
    actual_hours,
    predicted_hours
)

median_ae = median_absolute_error(
    actual_hours,
    predicted_hours
)

rmse = np.sqrt(
    mean_squared_error(
        actual_hours,
        predicted_hours
    )
)

r2 = r2_score(
    actual_hours,
    predicted_hours
)

baseline_hours = np.full(
    len(actual_hours),
    np.median(train_hours)
)

baseline_mae = mean_absolute_error(
    actual_hours,
    baseline_hours
)


# --------------------------------------------------
# 6. DISPLAY RESULTS
# --------------------------------------------------

print("\n========== RESOLUTION TIME MODEL RESULTS ==========")

print(f"Training records       : {len(X_train)}")
print(f"Validation records     : {len(X_val)}")

print(f"\nMAE                    : {mae:.2f} hours")
print(f"Median Absolute Error  : {median_ae:.2f} hours")
print(f"RMSE                   : {rmse:.2f} hours")
print(f"R2 Score               : {r2:.4f}")

print(f"\nBaseline Median MAE    : {baseline_mae:.2f} hours")

print(f"\nMAE in days            : {mae / 24:.2f} days")

print("\n===================================================")


# --------------------------------------------------
# 7. SAVE MODEL AND METRICS
# --------------------------------------------------

model.save_model(MODEL_PATH)

metrics = {
    "model": "CatBoostRegressor",
    "target": "historical_resolution_duration_hours",
    "training_records": int(len(X_train)),
    "validation_records": int(len(X_val)),
    "mae_hours": float(mae),
    "mae_days": float(mae / 24),
    "median_absolute_error_hours": float(median_ae),
    "rmse_hours": float(rmse),
    "r2_score": float(r2),
    "baseline_median_mae_hours": float(baseline_mae),
    "best_iteration": int(model.get_best_iteration()),
    "features": FEATURES
}

with open(METRICS_PATH, "w") as file:
    json.dump(metrics, file, indent=4)

print("\nModel saved:", MODEL_PATH)
print("Metrics saved:", METRICS_PATH)

print("\nResolution Time Model Training Completed!")