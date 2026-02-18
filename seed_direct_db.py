import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from uuid import uuid4
import random
from datetime import datetime, timezone
import certifi
import ssl

# URI from database.py (or default)
MONGO_URI = "mongodb+srv://shivaranjane:shivaranjane@cluster0.uc78u.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"

async def seed_data():
    client = AsyncIOMotorClient(
        MONGO_URI,
        tlsCAFile=certifi.where(),
        tlsAllowInvalidCertificates=True,
        tlsAllowInvalidHostnames=True
    )
    db = client.appliance_monitor
    collection = db.appliances

    # Test connection
    try:
        await client.admin.command('ping')
        print("Connected to MongoDB!")
    except Exception as e:
        print(f"Connection failed: {e}")
        return

    scenarios = [
        {
            "id": str(uuid4()),
            "name": "Smart Refrigerator",
            "category": "Kitchen",
            "power_rating": 200.0,
            "priority": "High",
            "current_mode": "Active",
            "modes": {"Standby": 10.0, "Active": 200.0},
            "health_score": 98.0,
            "status": "Healthy",
            "voltage_history": [220 + random.uniform(-2, 2) for _ in range(20)],
            "current_history": [0.9 + random.uniform(-0.05, 0.05) for _ in range(20)],
            "power_history": [198 + random.uniform(-5, 5) for _ in range(20)],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid4()),
            "name": "Living Room AC",
            "category": "HVAC",
            "power_rating": 1500.0,
            "priority": "High",
            "current_mode": "Active",
            "modes": {"Standby": 5.0, "Active": 1500.0},
            "health_score": 65.0,
            "status": "Warning",
            "voltage_history": [210 + random.uniform(-10, 5) for _ in range(20)], # 210V (Low)
            "current_history": [7.2 + random.uniform(-0.5, 0.5) for _ in range(20)],
            "power_history": [1512 + random.uniform(-20, 20) for _ in range(20)],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid4()),
            "name": "Washing Machine",
            "category": "Laundry",
            "power_rating": 800.0,
            "priority": "Medium",
            "current_mode": "Active",
            "modes": {"Standby": 2.0, "Active": 800.0},
            "health_score": 40.0,
            "status": "Critical",
            "voltage_history": [230 + random.uniform(-5, 5) for _ in range(20)],
            "current_history": [0.1, 3.5, 0.1, 0.2, 3.8, 0.1, 0.1] + [0.0]*13, # Erratic
            "power_history": [50, 700, 50, 60, 720, 50, 50] + [0.0]*13,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid4()),
            "name": "Gaming PC",
            "category": "Electronics",
            "power_rating": 600.0,
            "priority": "Low",
            "current_mode": "Active",
            "modes": {"Sleep": 10.0, "Active": 600.0},
            "health_score": 100.0,
            "status": "Healthy",
            "voltage_history": [220 + random.uniform(-1, 1) for _ in range(20)],
            "current_history": [2.5 + random.uniform(-0.1, 0.1) for _ in range(20)],
            "power_history": [550 + random.uniform(-10, 10) for _ in range(20)],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid4()),
            "name": "Old Microwave",
            "category": "Kitchen",
            "power_rating": 1200.0,
            "priority": "Medium",
            "current_mode": "Standby",
            "modes": {"Standby": 5.0, "Active": 1200.0},
            "health_score": 15.0,
            "status": "Critical",
            "voltage_history": [220 for _ in range(20)],
            "current_history": [0.0 for _ in range(20)],
            "power_history": [0.0 for _ in range(20)],
            "created_at": datetime.now(timezone.utc)
        }
    ]

    result = await collection.insert_many(scenarios)
    print(f"Inserted {len(result.inserted_ids)} appliances successfully.")
    client.close()

if __name__ == "__main__":
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    loop.run_until_complete(seed_data())
