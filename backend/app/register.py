from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr
import firebase_admin
from firebase_admin import credentials, firestore
import os
import requests
from dotenv import load_dotenv
from app.firebase_client import db

# Load environment variables
load_dotenv()

# Initialize Firebase Admin SDK
if not firebase_admin._apps:
    cred_path = os.getenv("FIREBASE_CREDENTIALS")
    if not cred_path or not os.path.exists(cred_path):
        raise RuntimeError("Missing or invalid FIREBASE_CREDENTIALS in .env")
    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred)

# Get Firebase API key for REST Authentication
FIREBASE_API_KEY = os.getenv("FIREBASE_API_KEY")
if not FIREBASE_API_KEY:
    raise RuntimeError("Missing FIREBASE_API_KEY in .env")

# Create FastAPI router
router = APIRouter(prefix="/register", tags=["Register"])

# Define input schema
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str

@router.post("/")
async def register_user(request: RegisterRequest):
    
    try:
        signup_url = f"https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={FIREBASE_API_KEY}"
        payload = {
            "email": request.email,
            "password": request.password,
            "returnSecureToken": True
        }

        response = requests.post(signup_url, json=payload)
        result = response.json()

        if response.status_code != 200:
            error_message = result.get("error", {}).get("message", "Failed to create user")
            if error_message == "EMAIL_EXISTS":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already in use."
                )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Firebase error: {error_message}"
            )

        uid = result["localId"]
        email = result["email"]

        #  Add user to Firestore
        user_ref = db.collection("users").document(uid)
        user_ref.set({
            "email": email,
            "uid": uid,
            "createdAt": firestore.SERVER_TIMESTAMP,    
        })

        progress_ref = db.collection("userProgress").document(uid)
    
        ID_FIRST_AREA = "eKkI1mhyXAVehBcVS2GW"
        
        progress_ref.set({
            ID_FIRST_AREA: {
                "isUnlocked": True,          
                "gameCompleted": False,   
                "quizCompleted": False,      
            },
            "Rc8QLK04Jf8mJ5lmiwVp": {
                "isUnlocked": False,          
                "gameCompleted": False,   
                "quizCompleted": False,      
            },
            "PkcidKRrgTQ9lvkXh6Uo": {
                "isUnlocked": False,          
                "gameCompleted": False,   
                "quizCompleted": False,      
            },
            "d7doIWselygjZnZvbtvE": {
                "isUnlocked": False,          
                "gameCompleted": False,   
                "quizCompleted": False,      
            },
            "OH2bdvoTWavlXLsdGgxl": {
                "isUnlocked": False,          
                "gameCompleted": False,   
                "quizCompleted": False,      
            },
            "PuHmJvdOop8awX6Lojr8": {
                "isUnlocked": False,          
                "gameCompleted": False,   
                "quizCompleted": False,      
            },
        })

        return {
            "message": "User registered successfully",
            "uid": uid,
            "email": email,
        }

    except HTTPException:
        raise  # rethrow known errors

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )
