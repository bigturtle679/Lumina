# Smart Study Planner - FastAPI AI Service Main Entry Point
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import uvicorn

# Load environment variables
load_dotenv()

# Import modules
from modules.scheduler import router as scheduler_router
from modules.backlog import router as backlog_router
from modules.preparedness import router as preparedness_router
from modules.chat import router as chat_router

app = FastAPI(
    title="Smart Study Planner AI Service",
    description="AI-powered backend for schedule generation, backlog recovery, preparedness scoring, and chat",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Include routers
app.include_router(scheduler_router)
app.include_router(backlog_router)
app.include_router(preparedness_router)
app.include_router(chat_router)

@app.get("/")
async def root():
    return {
        "message": "Smart Study Planner AI Service is running",
        "version": "1.0.0",
        "endpoints": [
            "/generate-schedule",
            "/backlog-recovery",
            "/preparedness-score",
            "/ai-chat"
        ]
    }

@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-services"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
