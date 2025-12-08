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
    score: float  # float pto use it for seconds
    metricType: str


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
        existing_score = existing_doc.to_dict() if existing_doc.exists else None

        is_lower_better = data.metricType.lower() == "time"

        should_update = False

        if existing_score is None:
            should_update = True
        else:
            existing_score = existing_score.get("score")
            if is_lower_better:
                # time
                if existing_score is None or data.score < existing_score:
                    should_update = True
            else:
                # score
                if existing_score is None or data.score > existing_score:
                    should_update = True

        if should_update:
            ref.set(
                {
                    "user": uid,
                    "areaId": data.areaId,
                    "score": data.score,
                    "metricType": data.metricType,
                    "timestamp": datetime.utcnow(),
                }
            )
            return {
                "message": "Highscore updated!",
                "newHighScore": data.score,
                "uid": uid
            }
        

        return {
            "message": "Existing highscore is higher or equal — no update performed",
            "existingScore": existing_score,
            "newScore": data.score,
            "metricType": data.metricType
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
                "timestamp": data.get("timestamp"),
                "metricType": data.get("metricType")
            })

        return {"highscores": highscores}

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch highscores: {str(e)}"
        )        
