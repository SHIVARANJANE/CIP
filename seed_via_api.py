import requests
import json

BASE_URL = "http://192.168.2.223:8000"

# User credentials (assuming we need a token)
USERNAME = "shivran006@gmail.com"
PASSWORD = "123"

def get_token():
    url = f"{BASE_URL}/auth/login"
    payload = {
        "username": USERNAME,  # OAuth2PasswordRequestForm expects 'username' field even for email
        "password": PASSWORD
    }
    # Note: FastAPI OAuth2PasswordRequestForm expects form data, not JSON
    response = requests.post(url, data=payload)
    if response.status_code == 200:
        return response.json()["access_token"]
    else:
        print(f"Login failed: {response.text}")
        # If login fails, maybe try registering? Or assume no auth needed for this specific test setup?
        # Based on previous routers, /appliances POST requires current_user.
        return None

def seed_appliances():
    token = get_token()
    if not token:
        print("Cannot get token. Aborting.")
        return

    headers = {"Authorization": f"Bearer {token}"}
    
    scenarios = [
        {
            "name": "Smart Refrigerator",
            "category": "Kitchen",
            "power_rating": 200.0,
            "current_mode": "Active",
            "modes": {"Standby": 10.0, "Active": 200.0},
            "health_score": 98.0,
            "status": "Healthy"
        },
        {
            "name": "Living Room AC",
            "category": "HVAC",
            "power_rating": 1500.0,
            "current_mode": "Active",
            "modes": {"Standby": 5.0, "Active": 1500.0},
            "health_score": 65.0,
            "status": "Warning"
        },
        {
            "name": "Washing Machine",
            "category": "Laundry",
            "power_rating": 800.0,
            "current_mode": "Active",
            "modes": {"Standby": 2.0, "Active": 800.0},
            "health_score": 40.0,
            "status": "Critical"
        },
        {
            "name": "Gaming PC",
            "category": "Electronics",
            "power_rating": 600.0,
            "current_mode": "Active",
            "modes": {"Sleep": 10.0, "Active": 600.0},
            "health_score": 100.0,
            "status": "Healthy"
        },
        {
            "name": "Old Microwave",
            "category": "Kitchen",
            "power_rating": 1200.0,
            "current_mode": "Standby",
            "modes": {"Standby": 5.0, "Active": 1200.0},
            "health_score": 15.0,
            "status": "Critical"
        }
    ]

    for app in scenarios:
        response = requests.post(f"{BASE_URL}/appliances/", json=app, headers=headers)
        if response.status_code == 200:
            print(f"Added {app['name']}")
        else:
            print(f"Failed to add {app['name']}: {response.text}")

if __name__ == "__main__":
    seed_appliances()
