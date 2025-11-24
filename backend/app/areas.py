from fastapi import APIRouter, HTTPException
from app.firebase_client import db
from google.cloud.firestore_v1.base_query import FieldFilter

router = APIRouter(prefix="/areas", tags=["Areas"])


@router.get("/")
def get_areas():
    areas_ref = db.collection("areas").order_by("order").stream()
    areas = []
    for doc in areas_ref:
        area = doc.to_dict()
        area["id"] = doc.id
        areas.append(area)
    return areas


@router.get("/{area_id}") 
def get_area(area_id: str):
    doc_ref = db.collection("areas").document(area_id)
    doc = doc_ref.get()

    if not doc.exists:
        raise HTTPException(status_code=404, detail="Area not found")

    area = doc.to_dict()
    area["id"] = doc.id
    return area


@router.get("/{area_id}/cards")
def get_area_cards(area_id: str):
    doc_ref = db.collection("memoryCards").where(filter=FieldFilter("areaId", "==", area_id)).stream()
    cards = [doc.to_dict() for doc in doc_ref]
    return cards



@router.get("/{area_id}/quiz")
def get_area_quiz_questions(area_id: str):
    doc_ref = db.collection("quizQuestions").where(filter=FieldFilter("areaId", "==", area_id)).stream()
    questions = [doc.to_dict() for doc in doc_ref]
    return questions


@router.get("/{area_id}/educational-messages")
async def get_educational_messages_for_area(area_id: str):
    messages_ref = db.collection('educationalMessages').where(filter=FieldFilter("areaId", "==", area_id)).stream()
    messages = [doc.to_dict() for doc in messages_ref]
    return messages 