import pymongo
import certifi
from pymongo.errors import ConnectionFailure, ConfigurationError

# Full URI from your config
URI = "mongodb+srv://shivaranjaneravishankar_db_user:x2t1G2hN6jPa4TFX@cluster0.hj1dih6.mongodb.net/?retryWrites=true&w=majority"

def test_connection():
    print(f"Attempting to connect to MongoDB Atlas...")
    try:
        # Create client with shorter timeout for testing
        client = pymongo.MongoClient(URI, serverSelectionTimeoutMS=5000, tlsCAFile=certifi.where())
        
        # The ismaster command is cheap and does not require auth.
        print("Checking server status...")
        client.admin.command('ismaster')
        print("OK Server is reachable!")

        # Now try ping which requires full connection
        print("Pinging database...")
        client.admin.command('ping')
        print("OK PING Successful! Connection is fully working.")
        
    except ConfigurationError as e:
        print(f"ERROR Configuration Error: {e}")
        print("If this is a DNS error, try installing dnspython: pip install dnspython")
    except ConnectionFailure as e:
        print(f"ERROR Connection Failed: {e}")
        print("\nPossible Causes:")
        print("1. Your IP Address is not whitelisted in MongoDB Atlas.")
        print("2. Your Network/Firewall is blocking Port 27017 (common on University/Office WiFi).")
        print("3. VPN or Proxy interference.")
        print("\nTry connecting to a Mobile Hotspot to test.")
    except Exception as e:
        print(f"ERROR Unexpected Error: {e}")

if __name__ == "__main__":
    test_connection()
