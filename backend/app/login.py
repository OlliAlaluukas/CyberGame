import os
import requests
from fastapi import APIRouter, HTTPException, status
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
FIREBASE_LOGIN_URL = (
    f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={FIREBASE_API_KEY}"
)

class LoginRequest(BaseModel):
    email: str
    password: str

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
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Missing FIREBASE_API_KEY in environment",
        )

    payload = {
        "email": credentials_in.email,
        "password": credentials_in.password,
        "returnSecureToken": True,
    }

    # Call Firebase REST API
    try:
        response = requests.post(FIREBASE_LOGIN_URL, json=payload)
        try:
            data = response.json()
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Firebase returned an invalid response",
            )
    except requests.RequestException:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to reach Firebase",
        )

    # Firebase authentication error
    if response.status_code != 200:
        detail = data.get("error", {}).get("message", "Login failed")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail,
        )

    # Verify ID token on backend
    try:
        decoded_token = auth.verify_id_token(data["idToken"])
        uid = decoded_token["uid"]
        print(f"✅ User {uid} verified successfully.")
    except Exception as e:
        print(f"Token verification failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token verification failed: {str(e)}"
        )

    # Return clean JSON
    return LoginResponse(
        email=data["email"],
        idToken=data["idToken"],
        refreshToken=data["refreshToken"],
        uid=uid,
    )
