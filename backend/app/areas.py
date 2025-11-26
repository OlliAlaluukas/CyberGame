from fastapi import APIRouter, HTTPException
from app.firebase_client import db
from google.cloud.firestore_v1.base_query import FieldFilter
from typing import List, Dict, Any
from firebase_admin import firestore 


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


@router.get("/{area_id}/sequencer")
async def get_area_sequencer_puzzle(area_id: str):
    """
    Recupera il puzzle sequencer risolvendo i riferimenti agli elementi della sequenza.
    """
 
    # 1. Recupera il documento principale del puzzle (assumiamo un solo puzzle per area)
    query_stream = db.collection("sequencerPuzzles").where(filter=FieldFilter("areaId", "==", area_id)).limit(1).stream()
    
    puzzle_docs = [doc for doc in query_stream]
    puzzle_data = puzzle_docs[0].to_dict()
    reference_array: List[firestore.DocumentReference] = puzzle_data.get("correctSequence", [])
    
    # 2. Risolvi i riferimenti (Fetch di ogni elemento dell'array)
    sequence_items: List[Dict[str, Any]] = []
    
    # Usiamo list comprehension con get() per recuperare tutti i documenti referenziati
    # Questo è un JOIN manuale
    for ref in reference_array:
        doc_snapshot = ref.get()
        if doc_snapshot.exists:
            item_data = doc_snapshot.to_dict()
            sequence_items.append(item_data)
    
    # 3. Ordina gli elementi recuperati per l'ordine corretto (campo 'order')
    # Questo è essenziale perché l'array di riferimenti potrebbe non essere ordinato
    sequence_items.sort(key=lambda item: item.get("order", 99))
    
    # 4. Costruisci la risposta finale (con gli oggetti completi)
    final_puzzle = {
        "areaId": area_id,
        "puzzleTitle": puzzle_data.get("puzzleTitle", "Sequencer Puzzle"),
        "correctSequence": sequence_items # Array di oggetti completi
    }
    
    return final_puzzle
   