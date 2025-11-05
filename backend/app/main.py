from fastapi import FastAPI
from app.firebase_client import db
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Enable CORS (Cross-Origin Resource Sharing)
# This allows our frontend (React Native app) to communicate with the FastAPI backend.
# Without it, the browser or mobile environment would block requests for security reasons.
# In development, we allow all origins ("*"), but in production we should restrict this
# to our actual frontend domain 
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to CyberQuest API!"}

# Just a demo
@app.get("/missions")
def get_missions():
    missions_ref = db.collection("missions")
    docs = missions_ref.stream()
    return [{"id": doc.id, **doc.to_dict()} for doc in docs]


@app.get("/areas")
def get_zones():
    areas_ref = db.collection("areas").order_by("order").stream()
    areas = []
    for doc in areas_ref:
        area = doc.to_dict()
        area["id"] = doc.id
        areas.append(area)
    return areas