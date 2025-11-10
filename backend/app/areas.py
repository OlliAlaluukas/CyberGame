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

@router.post("/{area_id}/unlock")
def unlock_area(area_id: str):
    print("Received unlock request for:", area_id)
    doc_ref = db.collection("areas").document(area_id)
    if not doc_ref.get().exists:
        raise HTTPException(status_code=404, detail="Area not found")
    doc_ref.update({"locked": False})
    return {"status": "ok", "area_id": area_id}
