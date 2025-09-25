# PersonaTutor

An AI-powered system that produces personalized, timestamped video study guides for each student.

## Overview

PersonaTutor takes a video (lecture/tutorial/course) and its time-aligned transcript, combines it with a student profile (interests, goals, prior knowledge, learning preferences), and returns a personalized summary with timestamps, explanations at the right difficulty, analogies that match the student's interests, and a short practice plan.

## Tech Stack

- **Ingestion**: yt-dlp, ffmpeg
- **ASR & Alignment**: OpenAI Whisper (+ pyannote.audio for diarization)
- **Embeddings**: bge-large / gte-large / nomic-embed (local-first); optional OpenAI embeddings
- **Vector Store**: Chroma (local)
- **Reranker**: bge-reranker-v2-m3 or Cohere Rerank
- **LLM**: OpenAI GPT-4
- **Framework**: LangChain + LangGraph for multi-agent orchestration
- **Vision/OCR**: OpenCV, pytesseract
- **Backend**: FastAPI + Uvicorn
- **Frontend**: React/Vite + Video.js + chapter markers
- **Storage**: PostgreSQL (profiles & JSON outputs), local file storage
- **Evaluation**: Unit tests for JSON validity + spot checks

## Quick Start

1. Install dependencies:
```bash
pip install -r requirements.txt
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your API keys
```

3. Run the backend:
```bash
uvicorn app.main:app --reload
```

4. Run the frontend:
```bash
cd frontend && npm run dev
```

## Happy Path Workflow

1. Upload video → yt-dlp/ffmpeg extract audio
2. Transcribe + align (Whisper) → {start,end,text}
3. Chunk by slide/silence/semantic change
4. Embed chunks → upsert to Chroma
5. Build retrieval plan from student goals/weaknesses
6. Retrieve+rerank 10–20 spans → synthesize 5–10 timestamped segments
7. Generate JSON (schema) → render in UI (chapters, highlights, quiz)

## Project Structure

```
PersonaTutor/
├── app/                    # FastAPI backend
│   ├── main.py            # FastAPI app entry point
│   ├── models/            # Pydantic models
│   ├── services/          # Business logic
│   ├── api/               # API routes
│   └── core/              # Core utilities
├── frontend/              # React frontend
├── prompts/               # LLM prompt templates
├── tests/                 # Test suite
├── requirements.txt       # Python dependencies
└── docker-compose.yml     # Development environment
```

## API Endpoints

- `POST /api/videos/upload` - Upload and process video
- `POST /api/videos/process` - Process video with student profile
- `GET /api/videos/{video_id}/study-guide` - Get personalized study guide
- `POST /api/students/profiles` - Create/update student profile
- `GET /api/students/{student_id}/profile` - Get student profile

## Environment Variables

```
OPENAI_API_KEY=your_openai_api_key
DATABASE_URL=postgresql://user:password@localhost/personatutor
CHROMA_PERSIST_DIRECTORY=./chroma_db
VIDEO_STORAGE_PATH=./videos
```
