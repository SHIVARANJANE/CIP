from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import users, appliances, reports
from backend.database import connect_to_mongo, close_mongo_connection
from backend.websocket_manager import manager

app = FastAPI(title="Appliance Health Monitor")

# CORS for React Native (local network access)
origins = ["*"] # Be specific in production, but for now *

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

app.include_router(users.router)
app.include_router(appliances.router)
app.include_router(reports.router)

@app.on_event("startup")
async def startup_db_client():
    await connect_to_mongo()

@app.on_event("shutdown")
async def shutdown_db_client():
    await close_mongo_connection()

@app.get("/")
async def root():
    return {"message": "Appliance Health Monitor API Running"}
