# AI Recruiter Platform — End-to-End AI Recruitment + Voice AI (Tunk.ai)

An industrial-grade AI Recruiting Platform that automates the recruitment lifecycle from application to candidate matching, interview scheduling, AI voice notifications (via Tunk.ai), feedback analysis, and offer management.

## System Architecture

- **Frontend**: React + Vite + Tailwind CSS (`frontend/`)
- **Main Backend**: Node.js + Express + MongoDB (`backend/`)
- **AI Service**: Python + FastAPI (`ai-service/`)
- **Voice AI**: Tunk.ai + Telephony Integration

## Getting Started

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- MongoDB (Local instance or MongoDB Atlas)

## Getting Started

Note: The background services (AI Service on port 8000 and Backend API on port 5000) are **already running in the background**!

If you want to start them manually in separate terminal windows, navigate back to the root project folder `RecruitAI-VoiceAgent` first (`cd ..` if inside a subfolder):

### 1. **Start AI Service (Python FastAPI)**
```powershell
# Make sure you are in: C:\Users\Sayali\OneDrive\Documents\RecruitAI-VoiceAgent\ai-service
cd ai-service
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
*(If you see `Errno 10048`, it means the AI service is already running on port 8000!)*

---

### 2. **Start Backend API (Node.js + Express)**
```powershell
# From root directory (C:\Users\Sayali\OneDrive\Documents\RecruitAI-VoiceAgent):
cd backend
node server.js
```

---

### 3. **Start Frontend UI (React + Vite)**
```powershell
# From root directory (C:\Users\Sayali\OneDrive\Documents\RecruitAI-VoiceAgent):
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser to view the live diagnostic health dashboard!
