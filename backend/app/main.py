from fastapi import FastAPI
from app.firebase_client import db
from fastapi.middleware.cors import CORSMiddleware
from app.register import router as register_router
from app.login import router as login_router
from app.areas import router as areas_router
from app.progress import router as progress_router

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or restrict to your Expo dev IP
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(register_router)
app.include_router(login_router)
app.include_router(areas_router)
app.include_router(progress_router)

@app.get("/")
def read_root():
    return {"message": "Welcome to CyberQuest API!"}

# Just a demo
@app.get("/missions")
def get_missions():
    missions_ref = db.collection("missions")
    docs = missions_ref.stream()
    return [{"id": doc.id, **doc.to_dict()} for doc in docs]


