from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict
from datetime import datetime, timezone
import uuid

class UserSchema(BaseModel):
    username: str = Field(...)
    email: EmailStr = Field(...)
    phone: str = Field(...)
    password: str = Field(...)

    class Config:
        json_schema_extra = {
            "example": {
                "username": "johndoe",
                "email": "johndoe@email.com",
                "phone": "+1234567890",
                "password": "strongpassword"
            }
        }

class UserLoginSchema(BaseModel):
    email: EmailStr = Field(...)
    password: str = Field(...)

    class Config:
        json_schema_extra = {
            "example": {
                "email": "johndoe@email.com",
                "password": "strongpassword"
            }
        }

# Appliance Model
class ApplianceSchema(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str = Field(...)
    category: str = Field(...) # e.g. "HVAC", "Lighting", "Kitchen"
    power_rating: float = Field(...) # Watts
    priority: str = Field(default="Medium") # Low, Medium, High
    current_mode: str = Field(default="Standby") # "Active", "Deep Sleep", etc.
    modes: Dict[str, float] = Field(...) # e.g., {"Standby": 5.0, "Active": 100.0}
    health_score: float = Field(default=100.0) # 0-100
    voltage_history: List[float] = [] # Last N readings
    current_history: List[float] = [] # Last N readings
    power_history: List[float] = [] # Last N readings
    status: str = Field(default="Healthy") # "Healthy", "Warning", "Critical"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        json_schema_extra = {
            "example": {
                "name": "Refrigerator",
                "category": "Kitchen",
                "power_rating": 150.0,
                "modes": {
                    "Standby": 10.0,
                    "Cooling": 150.0
                }
            }
        }

class UpdateApplianceSchema(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    power_rating: Optional[float] = None
    current_mode: Optional[str] = None
    health_score: Optional[float] = None
    status: Optional[str] = None

    class Config:
        json_schema_extra = {
            "example": {
                "name": "Smart Fridge",
                "current_mode": "Cooling",
                "health_score": 95.0,
                "status": "Healthy"
            }
        }


# Reading Model for historical data
class ReadingSchema(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    appliance_id: str = Field(...)
    voltage: float = Field(...)
    current: float = Field(...)
    power: float = Field(...)
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        json_schema_extra = {
            "example": {
                "appliance_id": "12345",
                "voltage": 220.5,
                "current": 1.2,
                "power": 264.6,
                "timestamp": "2023-01-01T12:00:00Z"
            }
        }

# Report Model (Data Structure for Reports)
class ReportDataSchema(BaseModel):
    appliance_id: str
    timestamp: datetime
    metrics: Dict[str, float] # voltage, current, power
    health_index: float
    recommendations: List[str]
    nlp_analysis: Optional[str] = None # Natural language description of state
    repair_cost_estimate: Optional[str] = None # Estimated cost if applicable

class NLPCheckResponse(BaseModel):
    status: str
    analysis: str
    suggestion: str
    estimated_cost: str


