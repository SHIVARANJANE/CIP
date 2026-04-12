import numpy as np
import pandas as pd
import joblib
import json
import os
from scipy.stats import skew, kurtosis

# Load Model Setup
# The models are generated in the root directory (d:\CIP) so we check for them there.
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(ROOT_DIR, "calibrated_model.pkl")
FEATURES_PATH = os.path.join(ROOT_DIR, "feature_columns.json")

class MLHealthPredictor:
    def __init__(self):
        self.model = None
        self.feature_cols = None
        self.prev_hi_map = {}
        
        # Mapping from string categories to numeric class
        self.CATEGORY_MAP = {
            "Laundry": 0,    # e.g., washing_machine
            "Kitchen": 1,    # e.g., refrigerator
            "HVAC": 1,       # fallback to refrigerator rules
            "Heating": 1,
            "Electronics": 1
        }
        
        self.SEVERITY_WEIGHTS = {
            0: np.array([1.0, 0.4, 0.6, 0.5, 0.0]),  # washing_machine
            1: np.array([1.0, 0.0, 0.0, 0.0, 0.0])   # refrigerator
        }

        self.VALID_CLASS_INDEX = {
            0: [0, 1, 2, 3],
            1: [0, 4]
        }
        
        self.load_model()

    def load_model(self):
        if os.path.exists(MODEL_PATH) and os.path.exists(FEATURES_PATH):
            self.model = joblib.load(MODEL_PATH)
            with open(FEATURES_PATH, "r") as f:
                self.feature_cols = json.load(f)
            print("OK ML Model loaded successfully!")
        else:
            print(f"WARNING ML Model not found at {MODEL_PATH}. Will fallback to heuristic or return None.")

    def compute_features(self, v_arr, i_arr, p_arr):
        """Extract statistical features from raw electrical timeseries"""
        # Ensure numpy arrays
        V = np.array(v_arr, dtype=float)
        I = np.array(i_arr, dtype=float)
        P = np.array(p_arr, dtype=float)
        
        if len(V) == 0:
            V = np.array([0.0])
            I = np.array([0.0])
            P = np.array([0.0])
        
        # Derived Metrics
        S = V * I  # Apparent Power
        PF = np.divide(P, S, out=np.ones_like(P), where=S!=0) # Power Factor
        # Reactive Power (Q)
        Q = np.sqrt(np.clip(S**2 - P**2, 0, None))
        
        features = {}
        
        # Active Power
        features["ActP_mean"] = np.mean(P)
        features["ActP_std"] = np.std(P)
        features["ActP_max"] = np.max(P)
        features["ActP_min"] = np.min(P)
        features["ActP_skew"] = skew(P) if np.std(P) > 0 and len(P) > 2 else 0
        features["ActP_kurt"] = kurtosis(P) if np.std(P) > 0 and len(P) > 3 else 0
        
        # Reactive Power
        features["RctP_mean"] = np.mean(Q)
        features["RctP_std"] = np.std(Q)
        features["RctP_max"] = np.max(Q)
        features["RctP_min"] = np.min(Q)
        features["RctP_skew"] = skew(Q) if np.std(Q) > 0 and len(Q) > 2 else 0
        features["RctP_kurt"] = kurtosis(Q) if np.std(Q) > 0 and len(Q) > 3 else 0

        # Apparent Power
        features["AppP_mean"] = np.mean(S)
        features["AppP_std"] = np.std(S)
        features["AppP_max"] = np.max(S)
        features["AppP_min"] = np.min(S)
        features["AppP_skew"] = skew(S) if np.std(S) > 0 and len(S) > 2 else 0
        features["AppP_kurt"] = kurtosis(S) if np.std(S) > 0 and len(S) > 3 else 0

        # Power Factor
        features["PF_mean"] = np.mean(PF)
        features["PF_std"] = np.std(PF)
        features["PF_max"] = np.max(PF)
        features["PF_min"] = np.min(PF)
        features["PF_skew"] = skew(PF) if np.std(PF) > 0 and len(PF) > 2 else 0
        features["PF_kurt"] = kurtosis(PF) if np.std(PF) > 0 and len(PF) > 3 else 0

        # Voltage
        features["V_mean"] = np.mean(V)
        features["V_std"] = np.std(V)
        features["V_max"] = np.max(V)
        features["V_min"] = np.min(V)
        features["V_skew"] = skew(V) if np.std(V) > 0 and len(V) > 2 else 0
        features["V_kurt"] = kurtosis(V) if np.std(V) > 0 and len(V) > 3 else 0

        # Current
        features["A_mean"] = np.mean(I)
        features["A_std"] = np.std(I)
        features["A_max"] = np.max(I)
        features["A_min"] = np.min(I)
        features["A_skew"] = skew(I) if np.std(I) > 0 and len(I) > 2 else 0
        features["A_kurt"] = kurtosis(I) if np.std(I) > 0 and len(I) > 3 else 0
        
        # Missing features placeholders (fill with 0 or mean)
        features["Fr_mean"] = 50.0  # Frequency 
        features["Fr_std"] = 0.0
        features["Fr_max"] = 50.0
        features["Fr_min"] = 50.0
        features["Fr_skew"] = 0.0
        features["Fr_kurt"] = 0.0
        features["Q_P_ratio_mean"] = np.mean(Q) / max(np.mean(P), 1)
        features["energy_delta"] = np.sum(P) / 60  # Mock
        features["current_rms"] = np.sqrt(np.mean(I**2))

        return features

    def calculate_health(self, appliance_id, category, v_arr, i_arr, p_arr):
        if not self.model or not self.feature_cols:
            return None # Model not loaded
            
        # 1. Compute features
        raw_features = self.compute_features(v_arr, i_arr, p_arr)
        
        # 2. Reorder to match training schema exact layout
        df_input = pd.DataFrame([raw_features])
        
        # Fill missing cols with 0
        for col in self.feature_cols:
            if col not in df_input.columns:
                df_input[col] = 0.0
                
        df_input = df_input[self.feature_cols]

        # 3. Predict Probabilities
        prob = self.model.predict_proba(df_input)[0]

        # 4. Compute Health Index
        appliance_type = self.CATEGORY_MAP.get(category, 1) # Default to 1

        valid_idx = self.VALID_CLASS_INDEX[appliance_type]
        mask = np.zeros_like(prob)
        mask[valid_idx] = 1
        filtered = prob * mask

        if filtered.sum() > 0:
            filtered = filtered / filtered.sum()

        weights = self.SEVERITY_WEIGHTS[appliance_type]
        raw_hi = np.dot(filtered, weights)
        
        # Map [0, 1] regression to [0, 100] scale
        raw_score = raw_hi * 100

        # 5. Exponential Moving Average Smoothing
        alpha = 0.8
        prev_hi = self.prev_hi_map.get(appliance_id, raw_score)
        smoothed_score = alpha * prev_hi + (1 - alpha) * raw_score
        self.prev_hi_map[appliance_id] = smoothed_score

        return float(smoothed_score)

predictor = MLHealthPredictor()
