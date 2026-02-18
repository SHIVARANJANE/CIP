from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import EmailStr
from fastapi.security import OAuth2PasswordBearer
from fastapi.encoders import jsonable_encoder
from jose import jwt, JWTError

from backend.database import db
from backend.models import UserSchema, UserLoginSchema
from backend.utils import verify_password, get_password_hash, create_access_token, SECRET_KEY, ALGORITHM

router = APIRouter(prefix="/auth", tags=["Authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = await db.get_database().users.find_one({"username": username})
    if user is None:
        raise credentials_exception
    return user

@router.post("/signup", response_description="Register a new user")
async def register(user: UserSchema):
    try:
        if (database := db.get_database()) is None:
            raise HTTPException(status_code=500, detail="Database not connected. Please check backend logs.")
            
        user_dict = jsonable_encoder(user)
        user_dict["password"] = get_password_hash(user_dict["password"])
        new_user = await db.get_database().users.insert_one(user_dict)
        created_user = await db.get_database().users.find_one({"_id": new_user.inserted_id})
        created_user["_id"] = str(created_user["_id"])  # Fix: Convert ObjectId to string
        return created_user
    except Exception as e:
        print(f"Error during signup: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/login", response_description="Login user")
async def login(credentials: UserLoginSchema):
    user = await db.get_database().users.find_one({"email": credentials.email})
    if user and verify_password(credentials.password, user["password"]):
        access_token = create_access_token(data={"sub": user["username"]})
        return {"access_token": access_token, "token_type": "bearer"}
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Incorrect email or password",
        headers={"WWW-Authenticate": "Bearer"},
    )

@router.post("/forgot-password")
async def forgot_password(email: EmailStr):
    # This would normally generate a token and email it.
    # For this task, we will just simulate the user getting a reset link.
    user = await db.get_database().users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="Email not found")
    # Simulate email sending:
    print(f"PASSWORD RESET REQUEST FOR: {email}") 
    return {"message": "Reset instructions sent to email."}

@router.post("/reset-password")
async def reset_password(token: str, new_password: str):
    # Verify token (mock: assuming token is username for simplicity here, but in prod use JWT)
    # Since we didn't implement email sending, assume token is username for this demo
    # (Or just accept email + new password directly if simpler for demo)
    
    # Let's say we accept email here for simplicity since we can't fully implement email flow securely without SMTP.
    # But usually reset-password is just submitting token.
    # I'll mock it: Token should verify user.
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid token")

    hashed_password = get_password_hash(new_password)
    await db.get_database().users.update_one(
        {"username": username}, 
        {"$set": {"password": hashed_password}}
    )
    return {"message": "Password updated successfully"}
