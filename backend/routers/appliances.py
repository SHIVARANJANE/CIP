from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.encoders import jsonable_encoder
from typing import List
from backend.database import db
from backend.models import ApplianceSchema, UpdateApplianceSchema
from backend.routers.users import get_current_user
from backend.websocket_manager import manager
from backend.ml_health import predictor

router = APIRouter(prefix="/appliances", tags=["Appliances"])

@router.post("/", response_description="Add new appliance")
async def create_appliance(appliance: ApplianceSchema, current_user = Depends(get_current_user)):
    try:
        appliance = jsonable_encoder(appliance)
        new_appliance = await db.get_database().appliances.insert_one(appliance)
        created_appliance = await db.get_database().appliances.find_one({"_id": new_appliance.inserted_id})
        created_appliance["_id"] = str(created_appliance["_id"])
        return created_appliance
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/seed_data", response_description="Seed test data")
async def seed_data():
    import random
    from datetime import datetime, timezone
    from uuid import uuid4
    
    
    # Clear existing appliances first to ensure clean state
    await db.get_database().appliances.delete_many({})

    scenarios = [
        # 1. High-End Inverter AC (Healthy)
        {
            "id": str(uuid4()),
            "name": "Master Bedroom AC",
            "category": "HVAC",
            "power_rating": 2000.0,
            "priority": "High",
            "current_mode": "Eco",
            "modes": {"Standby": 5.0, "Normal": 2000.0, "Eco": 1200.0, "Turbo": 2500.0},
            "health_score": 98.0,
            "status": "Healthy",
            "voltage_history": [230 + random.uniform(-2, 2) for _ in range(20)],
            "current_history": [5.2 + random.uniform(-0.1, 0.1) for _ in range(20)], # 1200W / 230V
            "power_history": [1200 + random.uniform(-20, 20) for _ in range(20)],
            "created_at": datetime.now(timezone.utc)
        },
        # 2. Smart Refrigerator (Healthy)
        {
            "id": str(uuid4()),
            "name": "Smart Fridge",
            "category": "Kitchen",
            "power_rating": 300.0,
            "priority": "High",
            "current_mode": "Normal",
            "modes": {"Standby": 10.0, "Normal": 300.0, "Holiday": 150.0},
            "health_score": 95.0,
            "status": "Healthy",
            "voltage_history": [230 + random.uniform(-1, 1) for _ in range(20)],
            "current_history": [1.3 + random.uniform(-0.05, 0.05) for _ in range(20)],
            "power_history": [300 + random.uniform(-10, 10) for _ in range(20)],
            "created_at": datetime.now(timezone.utc)
        },
        # 3. Old Washing Machine (Critical)
        {
            "id": str(uuid4()),
            "name": "Washing Machine",
            "category": "Laundry",
            "power_rating": 1000.0,
            "priority": "Medium",
            "current_mode": "Heavy",
            "modes": {"Standby": 2.0, "Normal": 600.0, "Heavy": 1000.0, "Quick": 400.0},
            "health_score": 42.0,
            "status": "Critical",
            "voltage_history": [220 for _ in range(20)],
            # Irregular current spikes simulating motor issue
            "current_history": [0.5, 4.5, 0.5, 0.5, 5.2, 0.5, 0.5, 4.8] + [0.5]*12,
            "power_history": [110, 990, 110, 110, 1144, 110, 110, 1056] + [110]*12,
            "created_at": datetime.now(timezone.utc)
        },
        # 4. Gaming PC (Warning)
        {
            "id": str(uuid4()),
            "name": "Gaming Station",
            "category": "Electronics",
            "power_rating": 850.0,
            "priority": "Low",
            "current_mode": "Boost",
            "modes": {"Sleep": 15.0, "Normal": 400.0, "Boost": 850.0},
            "health_score": 72.0,
            "status": "Warning",
            "voltage_history": [215 + random.uniform(-3, 3) for _ in range(20)], # Slightly low voltage
            "current_history": [3.9 + random.uniform(-0.2, 0.2) for _ in range(20)],
            "power_history": [840 + random.uniform(-30, 30) for _ in range(20)],
            "created_at": datetime.now(timezone.utc)
        },
        # 5. Electric Geyser (Healthy - Standby)
        {
            "id": str(uuid4()),
            "name": "Bathroom Geyser",
            "category": "Heating",
            "power_rating": 2000.0,
            "priority": "Medium",
            "current_mode": "Standby",
            "modes": {"Standby": 0.0, "Normal": 2000.0, "Eco": 1500.0},
            "health_score": 100.0,
            "status": "Healthy",
            "voltage_history": [230 for _ in range(20)],
            "current_history": [0.0 for _ in range(20)],
            "power_history": [0.0 for _ in range(20)],
            "created_at": datetime.now(timezone.utc)
        }
    ]
    
    await db.get_database().appliances.insert_many(scenarios)
    return {"message": "Database cleared and re-seeded with 5 smart appliances!"}

@router.get("/", response_description="List all appliances")
async def list_appliances(current_user = Depends(get_current_user)):
    appliances = await db.get_database().appliances.find().to_list(1000)
    # Convert _id to str for all appliances
    for app in appliances:
        if "_id" in app:
            app["_id"] = str(app["_id"])
    return appliances

@router.get("/{id}", response_description="Get a single appliance")
async def show_appliance(id: str, current_user = Depends(get_current_user)):
    try:
        appliance = await db.get_database().appliances.find_one({"id": id})
        if appliance:
            # Mock data generation if empty
            import random
            needs_update = False
            if not appliance.get("voltage_history"):
                appliance["voltage_history"] = [220 + random.uniform(-5, 5) for _ in range(20)]
                needs_update = True
            if not appliance.get("current_history"):
                base_current = appliance["current_mode"] == "Active" and 5.0 or 0.5
                appliance["current_history"] = [base_current + random.uniform(-0.1, 0.1) for _ in range(20)]
                needs_update = True
            if not appliance.get("power_history"):
                appliance["power_history"] = [v * c for v, c in zip(appliance["voltage_history"], appliance["current_history"])]
                needs_update = True
            
            if needs_update:
                await db.get_database().appliances.update_one({"id": id}, {"$set": {
                    "voltage_history": appliance["voltage_history"],
                    "current_history": appliance["current_history"],
                    "power_history": appliance["power_history"]
                }})
            
            # Check for critical health using ML Predictor
            ml_health = predictor.calculate_health(
                appliance_id=id,
                category=appliance.get("category", "General"),
                v_arr=appliance.get("voltage_history", []),
                i_arr=appliance.get("current_history", []),
                p_arr=appliance.get("power_history", [])
            )
            
            if ml_health is not None:
                health_score = ml_health
            else:
                health_score = appliance.get("health_score", 100)
                
            appliance["health_score"] = health_score
            new_status = appliance.get("status", "Healthy")
            
            if health_score < 50:
                new_status = "Critical"
            elif health_score < 70:
                new_status = "Warning"
            else:
                new_status = "Healthy"

            if new_status != appliance.get("status") or ml_health is not None:
                await db.get_database().appliances.update_one({"id": id}, {"$set": {"status": new_status, "health_score": health_score}})
                appliance["status"] = new_status # Update the local object to return correct data immediately

            if health_score < 70:
                await manager.broadcast(f"ALERT: {appliance['name']} health is degraded ({health_score:.1f}%) - Status: {new_status}")

            appliance["_id"] = str(appliance["_id"])
            return appliance
        raise HTTPException(status_code=404, detail=f"Appliance {id} not found")
    except Exception as e:
        print(f"Error fetching appliance: {e}")
        raise HTTPException(status_code=500, detail="Internal Server Error")

@router.put("/{id}", response_description="Update appliance")
async def update_appliance(id: str, req: UpdateApplianceSchema, current_user = Depends(get_current_user)):
    update_data = {k: v for k, v in req.dict().items() if v is not None}
    
    if len(update_data) >= 1:
        update_result = await db.get_database().appliances.update_one({"id": id}, {"$set": update_data})
        if update_result.modified_count == 1:
            if (updated_appliance := await db.get_database().appliances.find_one({"id": id})) is not None:
                updated_appliance["_id"] = str(updated_appliance["_id"])
                return updated_appliance
    
    if (existing_appliance := await db.get_database().appliances.find_one({"id": id})) is not None:
        existing_appliance["_id"] = str(existing_appliance["_id"])
        return existing_appliance
        
    raise HTTPException(status_code=404, detail=f"Appliance {id} not found")


@router.post("/{id}/readings", response_description="Add new reading")
async def add_reading(id: str, voltage: float, current: float, power: float):
    from datetime import datetime, timezone
    reading = {
        "appliance_id": id,
        "voltage": voltage,
        "current": current,
        "power": power,
        "timestamp": datetime.now(timezone.utc)
    }
    await db.get_database().readings.insert_one(reading)
    
    # Update appliance current state
    await db.get_database().appliances.update_one(
        {"id": id},
        {"$set": {
            "last_voltage": voltage,
            "last_current": current,
            "last_power": power,
            "last_updated": datetime.now(timezone.utc)
        },
        "$push": {
            "voltage_history": {"$each": [voltage], "$slice": -50},
            "current_history": {"$each": [current], "$slice": -50},
            "power_history": {"$each": [power], "$slice": -50}
        }}
    )
    return {"message": "Reading added"}

@router.get("/{id}/graph", response_description="Get graph data")
async def get_graph_data(id: str, metric: str = "power", time_range: str = "1h"):
    # Mock generating time-based data if no real readings exist
    # For real implementation, query the 'readings' collection
    from datetime import datetime, timedelta
    
    # Try to fetch real readings first
    readings_cursor = db.get_database().readings.find({"appliance_id": id}).sort("timestamp", -1).limit(60)
    readings = await readings_cursor.to_list(length=60)
    
    if readings and len(readings) > 5:
        data = []
        for r in reversed(readings):
            data.append({
                "time": r["timestamp"].strftime("%H:%M"),
                "value": r.get(metric, 0)
            })
        return data
        
    # Fallback to mock data if no readings
    now = datetime.now()
    data = []
    for i in range(60):
        t = now - timedelta(minutes=60-i)
        # Generate some realistic looking fluctuation
        import random
        base = 100
        if metric == "voltage": base = 220
        elif metric == "current": base = 5
        
        val = base + random.uniform(-base*0.1, base*0.1)
        data.append({
            "time": t.strftime("%H:%M"), # Time in minutes
            "value": round(val, 2)
        })
    return data

@router.get("/{id}/nlp_analysis", response_description="Get NLP Health Analysis")
async def get_nlp_analysis(id: str):
    appliance = await db.get_database().appliances.find_one({"id": id})
    if not appliance:
        raise HTTPException(status_code=404, detail="Appliance not found")
    
    # Simulate NLP Analysis
    health = appliance.get("health_score", 100)
    category = appliance.get("category", "General")
    name = appliance.get("name", "Appliance")
    
    status_text = "Good"
    analysis_text = f"The {name} is operating within normal parameters. Energy consumption patterns are consistent with healthy {category.lower()} behavior."
    suggestion = "No immediate maintenance required. Continue regular cleaning."
    cost = "₹0"
    
    if health < 50:
        status_text = "Critical Fault"
        analysis_text = f"CRITICAL: Detected irregular current spikes in {name}. This behavior is strongly indicative of a failing motor winding or severe compressor stress. Immediate attention required to prevent permanent failure."
        suggestion = f"Immediate Service Required: Check {category.lower()} motor capacitor and windings. Possible replacement needed."
        cost = "₹12,000 - ₹25,000 (Urgent Repair)"
    elif health < 75:
        status_text = "Warning"
        analysis_text = f"WARNING: {name} is showing signs of inefficiency. Slightly elevated power draw suggests dust accumulation or minor mechanical friction."
        suggestion = "Recommended Maintenance: Clean filters and intake vents. Check for obstructions."
        cost = "₹0 - ₹4,000 (Self-maintenance/Minor Service)"
        
    return {
        "status": status_text,
        "analysis": analysis_text,
        "suggestion": suggestion,
        "estimated_cost": cost
    }

@router.get("/dashboard/metrics", response_description="Overall Dashboard Metrics")
async def get_dashboard_metrics():
    # Aggregate data from all appliances
    appliances = await db.get_database().appliances.find().to_list(1000)
    
    total_power = sum(app.get("power_history", [0])[-1] if app.get("power_history") else 0 for app in appliances)
    # Voltage is usually standard per house, but let's average or take max
    avg_voltage = 220.0 # Default
    if appliances:
        voltages = [app.get("voltage_history", [220])[-1] if app.get("voltage_history") else 220 for app in appliances]
        avg_voltage = sum(voltages) / len(voltages) if voltages else 220
        
    total_current = total_power / avg_voltage if avg_voltage else 0
    
    return {
        "total_power": round(total_power, 2),
        "avg_voltage": round(avg_voltage, 2),
        "total_current": round(total_current, 2)
    }

@router.delete("/{id}", response_description="Delete appliance")
async def delete_appliance(id: str, current_user = Depends(get_current_user)):
    delete_result = await db.get_database().appliances.delete_one({"id": id})
    if delete_result.deleted_count == 1:
        return {"message": "Appliance deleted successfully"}
    raise HTTPException(status_code=404, detail=f"Appliance {id} not found")

