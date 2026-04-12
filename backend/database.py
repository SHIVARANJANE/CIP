from motor.motor_asyncio import AsyncIOMotorClient
import os

# Default to the provided string, but user must fill in password
# Alternatively, user can set MONGO_URI env var.
DEFAULT_URI = "mongodb+srv://shivaranjaneravishankar_db_user:x2t1G2hN6jPa4TFX@cluster0.hj1dih6.mongodb.net/?retryWrites=true&w=majority"

class Database:
    client: AsyncIOMotorClient = None
    db = None

    def get_database(self):
        return self.db

db = Database()

async def connect_to_mongo():
    uri = os.getenv("MONGO_URI", DEFAULT_URI)
    if "<db_password>" in uri:
        print("WARNING: MongoDB password not set. Please set MONGO_URI environment variable or update database.py")
    
    import certifi
    try:
        print("Connecting with tlsAllowInvalidCertificates=True...")
        # Try connecting with lenient SSL settings and disabled hostname check
        db.client = AsyncIOMotorClient(
            uri, 
            tlsCAFile=certifi.where(), 
            tlsAllowInvalidCertificates=True,
            tlsAllowInvalidHostnames=True
        )
        # PING to verify connection
        await db.client.admin.command('ping')
        print("OK MongoDB Connection Verified!")
        db.db = db.client.appliance_monitor
    except Exception as e:
        print(f"ERROR MongoDB Connection Failed: {e}")
        print("WARNING  CRITICAL ERROR: Your system is blocking the SSL handshake.")
        print("   Most likely cause: Antivirus (Kaspersky/Bitdefender/McAfee) 'Encrypted Web Scan' or 'SSL Scanning'.")
        print("   Solution: Disable SSL/HTTPS Scanning in your Antivirus settings for port 27017.")
        print("   Alternative: Install MongoDB Community Server locally.")

async def close_mongo_connection():
    db.client.close()
    print("Closed MongoDB connection")

def get_database():
    return db.db
