from fastapi import FastAPI
from app.firebase_client import db

app = FastAPI()

@app.get("/")
def read_root():
    return {"message": "Welcome to CyberQuest API!"}

@app.get("/missions")
def get_missions():
    missions_ref = db.collection("missions")
    docs = missions_ref.stream()
    return [{"id": doc.id, **doc.to_dict()} for doc in docs]