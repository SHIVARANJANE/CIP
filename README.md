# Appliance Health Monitoring System (React Native + Python/FastAPI)

This project consists of a React Native mobile application and a Python FastAPI backend. It is designed to run on a local network (RPi + Mobile) with optional cloud DB sync.

## Prerequisites

- Node.js & npm
- Python 3.9+
- MongoDB Atlas Account (or local MongoDB)
- Expo Go App on Android/iOS

## Setup Instructions

### 1. Backend (Raspberry Pi / Server)

Navigate to the `backend` directory:

```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\Activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
# (or install manually: fastapi uvicorn motor python-jose[cryptography] passlib[bcrypt] python-multipart reportlab jinja2 paho-mqtt requests matplotlib numpy)
```

**Configuration:**
- Open `backend/database.py`.
- Update the `DEFAULT_URI` with your actual MongoDB Atlas connection string (including password).
- ALternatively, set `MONGO_URI` environment variable.

**Run Server:**
```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
Make note of your computer's local IP address (e.g., `192.168.1.X`).

### 2. Frontend (Mobile App)

Navigate to the `frontend` directory:

```bash
cd frontend
npm install
```

**Configuration:**
- Open `frontend/api/client.js`.
- Update `API_URL` to point to your backend IP:
  ```javascript
  const API_URL = 'http://192.168.1.5:8000'; // Replace with YOUR IP
  ```

**Run App:**
```bash
npx expo start
```
- Scan the QR code with Expo Go (Android) or use Camera (iOS).
- Ensure your phone and computer are on the **SAME WiFi network**.

## Features

- **Authentication**: Login, Signup, Forgot Password, Reset Password.
- **Dashboard**: View all appliances and their status.
- **Add Appliance**: Form to register new devices ensuring all inputs (Name, Category, Power, Priority).
- **Details**: View real-time (mocked) graphs for Voltage, Current, Power.
- **Reports**: Generate and download PDF health reports including charts.
- **Notification**: Simulates alerts via Health Status.

## Notes

- The backend mocks sensor data generation for charts if no history exists.
- The app generates PDF on the server side and sends it as a Base64 string to the client/phone for saving.
