from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr
import firebase_admin
from firebase_admin import auth, credentials
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize Firebase if not already done
if not firebase_admin._apps:
    cred_path = os.getenv("FIREBASE_CREDENTIALS")
    if not cred_path or not os.path.exists(cred_path):
        raise RuntimeError("Missing or invalid FIREBASE_CREDENTIALS in .env")
    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred)

# Create FastAPI router
router = APIRouter(prefix="/register", tags=["Register"])

# Define input schema
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str

@router.post("/")
async def register_user(request: RegisterRequest):
    try:
        # Create a new Firebase user
        user = auth.create_user(
            email=request.email,
            password=request.password
        )

        return {
            "message": "User registered successfully",
            "uid": user.uid,
            "email": user.email,
        }

    except auth.EmailAlreadyExistsError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already in use."
        )

    except auth.InvalidPasswordError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password is invalid or too short (must be ≥ 6 chars)."
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )
