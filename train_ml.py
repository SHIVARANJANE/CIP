import numpy as np
import pandas as pd
import json
import joblib

from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight
from sklearn.calibration import CalibratedClassifierCV

from xgboost import XGBClassifier

print("Loading data...")
df = pd.read_csv("engineered_features_with_appliance.csv")

file_label_df = (
    df.groupby("file_id")["label"]
      .first()
      .reset_index()
)

train_files_df, test_files_df = train_test_split(
    file_label_df,
    test_size=5,
    random_state=42,
    stratify=file_label_df["label"]
)

train_file_ids = train_files_df["file_id"].values
train_df = df[df["file_id"].isin(train_file_ids)].copy()

file_level_cols = [
    "file_mean_ActP",
    "file_std_ActP",
    "file_mean_PF",
    "file_mean_A",
    "file_std_A",
    "file_duration"
]

drop_cols = ["label", "file_id"] + file_level_cols

X_train = train_df.drop(columns=drop_cols)
y_train = train_df["label"]

# Save feature schema
with open("feature_columns.json", "w") as f:
    json.dump(X_train.columns.tolist(), f)

print("Computing class weights...")
class_weights = compute_class_weight(
    class_weight='balanced',
    classes=np.unique(y_train),
    y=y_train
)
weight_dict = dict(zip(np.unique(y_train), class_weights))
sample_weights = y_train.map(weight_dict)

print("Training model...")
model = XGBClassifier(
    objective="multi:softprob",
    num_class=5,
    max_depth=4,
    learning_rate=0.03,
    n_estimators=200,
    subsample=0.7,
    colsample_bytree=0.7,
    reg_alpha=0.7,
    reg_lambda=1.8,
    min_child_weight=2,
    gamma=0.2,
    random_state=42,
    eval_metric="mlogloss"
)
model.fit(X_train, y_train, sample_weight=sample_weights)
model.save_model("appliance_health_xgb_model.json")

print("Calibrating model...")
calibrated_model = CalibratedClassifierCV(
    model,
    method="isotonic",
    cv=5
)
calibrated_model.fit(X_train, y_train)

print("Saving complete calibrated model pipeline...")
joblib.dump(calibrated_model, "calibrated_model.pkl")
print("Done!")
