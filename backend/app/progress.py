from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin import auth, firestore
from app.firebase_client import db
from pydantic import BaseModel, EmailStr
from typing import Dict, Any

router = APIRouter(prefix="/progress", tags=["Progress"])
bearer_scheme = HTTPBearer()

class UserDataResponse(BaseModel):
    uid: str
    email: EmailStr
    unlockedAreas: Dict[str, bool] = {} 


async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer_scheme)):
    print("in current user")
    try:
        token = creds.credentials
        decoded_token = auth.verify_id_token(token)
        print(decoded_token["uid"])
        return decoded_token["uid"]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


class UnlockRequest(BaseModel):
    areaId: str

@router.post("/unlock/")
async def unlock_area(
    request: UnlockRequest, 
    uid: str = Depends(get_current_user) 
):
    """
    unlock new area for authenthicated user
    UID is obtained from token
    """
    try:
        user_ref = db.collection("users").document(uid)
        await user_ref.update({
            f"unlockedAreas.{request.areaId}": True
        })
        
        return {"message": f"Area {request.areaId} unlocked for user {uid}"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to unlock area: {str(e)}"
        )
    

@router.get("/me/", response_model=UserDataResponse)
async def get_user_data(uid: str = Depends(get_current_user)):
    try:
        user_ref = db.collection("users").document(uid)
        doc = await user_ref.get() 
        
        if not doc.exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, 
                detail="User document not found in Firestore"
            )
            
        return doc.to_dict()

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch user data: {str(e)}"
        )