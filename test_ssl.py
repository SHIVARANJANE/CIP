import ssl
import socket
import sys

# Testing against a specific shard found in your logs
hostname = 'ac-gsz90lw-shard-00-00.hj1dih6.mongodb.net'
port = 27017

print(f"Python: {sys.version}")
print(f"OpenSSL: {ssl.OPENSSL_VERSION}")

context = ssl.create_default_context()
context.check_hostname = False
context.verify_mode = ssl.CERT_NONE
print("Context created with verify_mode=CERT_NONE (Allow Invalid Certs).")

try:
    print(f"Connecting to {hostname}:{port}...")
    with socket.create_connection((hostname, port), timeout=10) as sock:
        with context.wrap_socket(sock, server_hostname=hostname) as ssock:
            print("✅ SSL Handshake Successful!")
            print(f"   Cipher: {ssock.cipher()}")
            print(f"   Protocol: {ssock.version()}")
            print(f"   Peer Cert: {ssock.getpeercert(binary_form=True)[:20]}...")
except Exception as e:
    print(f"❌ Handshake Failed: {e}")
    import traceback
    traceback.print_exc()
