from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.health import router as health_router

app = FastAPI(
    title="AI Recruiter AI Engine",
    description="Microservice for Resume Parsing, Job Parsing, and Semantic Candidate Matching",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routes
app.include_router(health_router)
from app.routes.match import router as match_router
from app.routes.parse import router as parse_router
app.include_router(match_router)
app.include_router(parse_router)

if __name__ == "__main__":
    import uvicorn
    from app.config import settings
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
