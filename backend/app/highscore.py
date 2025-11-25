from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin import auth
from app.firebase_client import db
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/highscore", tags=["Highscore"])
bearer_scheme = HTTPBearer()

class HighscoreRequest(BaseModel):
    areaId: str
    score: int


async def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    token = creds.credentials
    try:
        decoded = auth.verify_id_token(token)
        return decoded["uid"]
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        )


@router.post("/submit")
async def submit_highscore(
    data: HighscoreRequest, 
    uid: str = Depends(get_current_user)
):
    """
    Saves the user's highscore only if it's higher than the existing one.
    A document is created if it doesn't exist.
    """
    try:
        doc_id = f"{uid}_{data.areaId}"
        ref = db.collection("highscores").document(doc_id)

        # Fetch existing score
        existing_doc = ref.get()
        existing_score = None

        if existing_doc.exists:
            existing_score = existing_doc.to_dict().get("score")

        # If the score exists and it's higher, do NOT update
        if existing_score is not None and existing_score >= data.score:
            return {
                "message": "Existing highscore is higher or equal — no update performed",
                "existingScore": existing_score,
                "newScore": data.score
            }

        # Update (or create) with NEW highscore
        ref.set(
            {
                "user": uid,
                "areaId": data.areaId,
                "score": data.score,
                "timestamp": datetime.utcnow(),
            }
        )

        return {
            "message": "Highscore updated!",
            "newHighScore": data.score,
            "uid": uid
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save highscore: {str(e)}"
        )

@router.get("/me")
async def get_my_highscores(uid: str = Depends(get_current_user)):
    """
    Returns all highscores for the authenticated user.
    """
    try:
        scores_ref = db.collection("highscores")
        query = scores_ref.where("user", "==", uid)

        results = query.stream()

        highscores = []
        for doc in results:
            data = doc.to_dict()
            highscores.append({
                "areaId": data.get("areaId"),
                "score": data.get("score"),
                "timestamp": data.get("timestamp")
            })

        return {"highscores": highscores}

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch highscores: {str(e)}"
        )        
