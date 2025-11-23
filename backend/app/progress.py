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

async def get_user_id(creds: HTTPAuthorizationCredentials = Depends(bearer_scheme)):
    try:
        token = creds.credentials
        decoded_token = auth.verify_id_token(token)
        return decoded_token["uid"] 
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_next_area_id(current_area_id: str) -> str | None:
    """Retrieve all ordered areas and find the ID of the next area."""
    areas_ref = db.collection("areas")
    areas_docs = areas_ref.order_by("order").stream()
    
    areas_list = []
    for doc in areas_docs:
        area_data = doc.to_dict()
        area_data['id'] = doc.id 
        areas_list.append(area_data)
    
    currentIndex = -1
    for i, area in enumerate(areas_list):
        if area['id'] == current_area_id: 
            currentIndex = i
            break
            
    if currentIndex == -1: 
        return None 
    
    nextIndex = currentIndex + 1
    if nextIndex < len(areas_list):
        return areas_list[nextIndex].get("id")
    else:
        return None 


def check_and_unlock_next_area(user_id: str, current_area_id: str) -> bool:
    """Checks if the game and the quiz are completed and unlocks next area"""
        
    progress_ref = db.collection("userProgress").document(user_id)
    progress_doc = progress_ref.get()

    if not progress_doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Progress document not found")

    progress_data = progress_doc.to_dict()
    current_area_data = progress_data.get(current_area_id, {})
    
    game_done = current_area_data.get("gameCompleted", False) 
    quiz_done = current_area_data.get("quizCompleted", False)
    
    unlocked = False

    if game_done and quiz_done:
        next_area_id = get_next_area_id(current_area_id)

        if next_area_id:
            # Unlock and initialize next area 
            progress_ref.update({
                f"{current_area_id}.isCompleted": True, 
                
                f"{next_area_id}.isUnlocked": True,
                f"{next_area_id}.gameCompleted": False, 
                f"{next_area_id}.quizCompleted": False
            })
            unlocked = True
        else:
            # There are no further areas
            progress_ref.update({ f"{current_area_id}.isCompleted": True })

    return unlocked


@router.get("/user")
def get_current_user_data(
    uid: str = Depends(get_user_id),
):
    """Returns the essential personal data (email, uid, createdAt) from the 'users' collection."""
    try:
        user_ref = db.collection("users").document(uid)
        user_doc = user_ref.get()

        if not user_doc.exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User data not found in Firestore"
            )
        return user_doc.to_dict()

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve user data: {str(e)}"
        )


@router.get("/me")
def get_user_progress(
    uid: str = Depends(get_user_id),
):
    """Returns the entire user progress document from the userProgress collection."""
    try:
        progress_ref = db.collection("userProgress").document(uid)
        progress_doc = progress_ref.get()

        if not progress_doc.exists:
            # If the progress document does not exist, return an empty but valid structure.
            return {} 

        return progress_doc.to_dict()

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve user progress: {str(e)}"
        )

@router.post("/{area_id}/complete-game", status_code=status.HTTP_200_OK)
def complete_memory(
    area_id: str, 
    uid: str = Depends(get_user_id), 
):
    """Record the completion of the Game and check for unlock."""
    
    progress_ref = db.collection("userProgress").document(uid)
    
    # 1. Update Firestore: gameCompleted = True
    progress_ref.update({
        f"{area_id}.gameCompleted": True 
    })
    
    # 2. Checl if next area can be unlocked 
    unlocked = check_and_unlock_next_area(uid, area_id)
    
    return {
        "message": "Memory completed and recorded.", 
        "unlocked_next_area": unlocked
    }


@router.post("/{area_id}/complete-quiz", status_code=status.HTTP_200_OK)
def complete_quiz(
    area_id: str, 
    uid: str = Depends(get_user_id),
):
    """Record the completion of the Quiz and check for unlock."""
    
    progress_ref = db.collection("userProgress").document(uid)
    
    # 1. Update Firestore: quizCompleted = True
    progress_ref.update({
        f"{area_id}.quizCompleted": True
    })
    
    # 2. Checl if next area can be unlocked 
    unlocked = check_and_unlock_next_area(uid, area_id)
    
    return {
        "message": "Quiz completed and recorded.", 
        "unlocked_next_area": unlocked
    }