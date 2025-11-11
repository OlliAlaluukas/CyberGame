from fastapi import APIRouter, HTTPException
from app.firebase_client import db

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

@router.post("/{area_id}/unlock")
def unlock_area(area_id: str):
    doc_ref = db.collection("areas").document(area_id)
    if not doc_ref.get().exists:
        raise HTTPException(status_code=404, detail="Area not found")
    doc_ref.update({"locked": False})
    return {"status": "ok", "area_id": area_id}


@router.get("/{area_id}/cards")
def get_area_cards(area_id: str):
    doc_ref = db.collection("memoryCards").where("areaId", "==", area_id).stream()
    cards = [doc.to_dict() for doc in doc_ref]
    return cards