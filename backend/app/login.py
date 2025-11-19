import os
import requests
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from dotenv import load_dotenv
import firebase_admin
from firebase_admin import credentials, auth

# Load .env variables
load_dotenv()


# Initialize Firebase Admin if not already
if not firebase_admin._apps:
    cred_path = os.getenv("FIREBASE_CREDENTIALS")
    if not cred_path or not os.path.exists(cred_path):
        raise RuntimeError("Missing or invalid FIREBASE_CREDENTIALS in .env")
    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred)

router = APIRouter(prefix="/login", tags=["login"])

# Firebase REST API endpoint for sign-in
FIREBASE_API_KEY = os.getenv("FIREBASE_API_KEY")
FIREBASE_LOGIN_URL = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={FIREBASE_API_KEY}"

# Request model
class LoginRequest(BaseModel):
    email: str
    password: str

# Response model
class LoginResponse(BaseModel):
    email: str
    idToken: str
    refreshToken: str
    uid: str



@router.post("/", response_model=LoginResponse)
def login_user(credentials_in: LoginRequest):
    """
    Logs in a user using Firebase Authentication REST API.
    """

    if not FIREBASE_API_KEY:
        raise HTTPException(status_code=500, detail="Missing FIREBASE_API_KEY in environment")

    payload = {
        "email": credentials_in.email,
        "password": credentials_in.password,
        "returnSecureToken": True,
    }

    # Call Firebase REST API
    response = requests.post(FIREBASE_LOGIN_URL, json=payload)
    data = response.json()

    if response.status_code != 200:
        detail = data.get("error", {}).get("message", "Login failed")
        raise HTTPException(status_code=400, detail=detail)

    # Optionally verify token server-side with Firebase Admin
    try:
        decoded_token = auth.verify_id_token(data["idToken"])
        uid = decoded_token['uid']
        print(f"✅ User {decoded_token['uid']} verified successfully.")
    except Exception as e:
        print(f"Token verification failed: {e}")
        # Ferma l'esecuzione se il token non è valido
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, 
            detail="Token verification failed"
        )

    return LoginResponse(
        email=data["email"],
        idToken=data["idToken"],
        refreshToken=data["refreshToken"],
        uid=uid
    )
