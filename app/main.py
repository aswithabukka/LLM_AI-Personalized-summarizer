from fastapi import FastAPI, HTTPException, UploadFile, File, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os
import json
import uuid
from pathlib import Path
from typing import Optional
import tempfile
import shutil
from datetime import datetime

from app.models.schemas import (
    VideoMetadata, StudentProfile, PersonalizedStudyGuide,
    ProcessVideoRequest, VideoUploadResponse, ProcessingStatus
)
from app.services.video_processor import VideoProcessor
from app.services.persona_tutor import PersonaTutorService
from app.core.config import get_settings

# Initialize FastAPI app
app = FastAPI(
    title="PersonaTutor API",
    description="AI-powered personalized video study guides",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services lazily
settings = get_settings()
video_processor = None
persona_tutor = None

def get_video_processor():
    global video_processor
    if video_processor is None:
        print("🔄 Initializing VideoProcessor...")
        video_processor = VideoProcessor(settings.VIDEO_STORAGE_PATH)
        print("✅ VideoProcessor initialized")
    return video_processor

def get_persona_tutor():
    global persona_tutor
    if persona_tutor is None:
        print("🔄 Initializing PersonaTutorService...")
        try:
            persona_tutor = PersonaTutorService(
                openai_api_key=settings.OPENAI_API_KEY,
                chroma_persist_dir=settings.CHROMA_PERSIST_DIRECTORY
            )
            print("✅ PersonaTutorService initialized")
        except Exception as e:
            print(f"❌ Failed to initialize PersonaTutorService: {e}")
            # Return None and handle gracefully
            return None
    return persona_tutor

# In-memory storage for processing status (use Redis in production)
processing_status = {}


@app.get("/")
async def root():
    return {"message": "PersonaTutor API is running"}


@app.post("/api/videos/upload-url", response_model=VideoUploadResponse)
async def upload_video_from_url(
    url: str,
    background_tasks: BackgroundTasks
):
    """Upload and process video from URL."""
    try:
        # Start processing in background
        video_id = str(uuid.uuid4())
        processing_status[video_id] = ProcessingStatus(
            video_id=video_id,
            status="uploaded",
            progress=0,
            message="Video upload started",
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        
        # Start background processing
        import asyncio
        asyncio.create_task(process_video_background(video_id, url))
        
        return VideoUploadResponse(
            video_id=video_id,
            status="processing",
            message="Video processing started"
        )
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/videos/upload-file", response_model=VideoUploadResponse)
async def upload_video_file(
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = None
):
    """Upload video file."""
    try:
        video_id = str(uuid.uuid4())
        
        # Save uploaded file
        video_dir = Path(settings.VIDEO_STORAGE_PATH) / video_id
        video_dir.mkdir(parents=True, exist_ok=True)
        
        file_path = video_dir / f"video.{file.filename.split('.')[-1]}"
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Create metadata
        metadata = VideoMetadata(
            id=video_id,
            title=file.filename,
            duration_seconds=0,  # Will be updated after processing
            url=None
        )
        
        processing_status[video_id] = ProcessingStatus(
            video_id=video_id,
            status="uploaded",
            progress=10,
            message="File uploaded successfully",
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        
        if background_tasks:
            background_tasks.add_task(process_uploaded_file_background, video_id, str(file_path))
        
        return VideoUploadResponse(
            video_id=video_id,
            status="uploaded",
            message="File uploaded successfully",
            metadata=metadata
        )
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/videos/{video_id}/status", response_model=ProcessingStatus)
async def get_processing_status(video_id: str):
    """Get video processing status."""
    if video_id not in processing_status:
        raise HTTPException(status_code=404, detail="Video not found")
    
    return processing_status[video_id]


@app.post("/api/videos/{video_id}/study-guide", response_model=PersonalizedStudyGuide)
async def generate_study_guide(
    video_id: str,
    student_profile: StudentProfile,
    task: str = "study_guide"
):
    """Generate personalized study guide for a video."""
    try:
        # Check if video processing is complete
        if video_id not in processing_status:
            raise HTTPException(status_code=404, detail="Video not found")
        
        status = processing_status[video_id]
        if status.status != "completed":
            raise HTTPException(status_code=400, detail="Video processing not complete")
        
        # Load video data
        video_dir = Path(settings.VIDEO_STORAGE_PATH) / video_id
        
        # Load metadata
        metadata_file = video_dir / "metadata.json"
        if not metadata_file.exists():
            raise HTTPException(status_code=404, detail="Video metadata not found")
        
        with open(metadata_file) as f:
            metadata_data = json.load(f)
        metadata = VideoMetadata(**metadata_data)
        
        # Load transcript
        transcript_file = video_dir / "transcript.json"
        if not transcript_file.exists():
            raise HTTPException(status_code=404, detail="Transcript not found")
        
        with open(transcript_file) as f:
            transcript_data = json.load(f)
        transcript = [TranscriptSegment(**seg) for seg in transcript_data]
        
        # Load keyframes (optional)
        keyframes = []
        keyframes_file = video_dir / "keyframes.json"
        if keyframes_file.exists():
            with open(keyframes_file) as f:
                keyframes_data = json.load(f)
            keyframes = [SlideKeyframe(**kf) for kf in keyframes_data]
        
        # Create request
        request = ProcessVideoRequest(
            video_metadata=metadata,
            transcript=transcript,
            slides_or_keyframes=keyframes if keyframes else None,
            student_profile=student_profile,
            task=task
        )
        
        # Generate study guide
        study_guide = get_persona_tutor().generate_study_guide(request)
        
        # Estimate reading time
        reading_time = get_persona_tutor().estimate_reading_time(study_guide)
        study_guide.reading_time_minutes = reading_time
        
        # Save study guide
        study_guide_file = video_dir / f"study_guide_{student_profile.name.replace(' ', '_')}.json"
        with open(study_guide_file, 'w') as f:
            json.dump(study_guide.dict(), f, indent=2)
        
        return study_guide
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/videos/{video_id}/transcript")
async def get_transcript(video_id: str):
    """Get video transcript."""
    video_dir = Path(settings.VIDEO_STORAGE_PATH) / video_id
    transcript_file = video_dir / "transcript.json"
    
    if not transcript_file.exists():
        raise HTTPException(status_code=404, detail="Transcript not found")
    
    with open(transcript_file) as f:
        return json.load(f)


@app.get("/api/videos/{video_id}/keyframes")
async def get_keyframes(video_id: str):
    """Get video keyframes."""
    video_dir = Path(settings.VIDEO_STORAGE_PATH) / video_id
    keyframes_file = video_dir / "keyframes.json"
    
    if not keyframes_file.exists():
        return []
    
    with open(keyframes_file) as f:
        return json.load(f)


async def process_video_background(video_id: str, url: str):
    """Background task to process video from URL."""
    try:
        # Update status
        processing_status[video_id].status = "processing"
        processing_status[video_id].progress = 20
        processing_status[video_id].message = "Downloading video"
        processing_status[video_id].updated_at = datetime.utcnow()
        
        print(f"Starting video processing for {video_id} with URL: {url}")
        
        # Download video
        actual_video_id, metadata = get_video_processor().download_video(url)
        print(f"Video downloaded successfully: {metadata.title}")
        
        # Update video_id mapping if needed
        if actual_video_id != video_id:
            processing_status[actual_video_id] = processing_status.pop(video_id)
            video_id = actual_video_id
        
        # Save metadata
        video_dir = Path(settings.VIDEO_STORAGE_PATH) / video_id
        metadata_file = video_dir / "metadata.json"
        with open(metadata_file, 'w') as f:
            json.dump(metadata.dict(), f, indent=2)
        
        processing_status[video_id].progress = 50
        processing_status[video_id].message = "Processing video (transcription and analysis)"
        processing_status[video_id].updated_at = datetime.utcnow()
        
        print(f"Starting video processing for {video_id}")
        
        # Process video
        transcript, keyframes = get_video_processor().process_video_complete(video_id)
        
        print(f"Video processing complete. Transcript segments: {len(transcript)}, Keyframes: {len(keyframes)}")
        
        processing_status[video_id].progress = 90
        processing_status[video_id].message = "Saving results"
        processing_status[video_id].updated_at = datetime.utcnow()
        
        # Save results
        get_video_processor().save_transcript(video_id, transcript)
        get_video_processor().save_keyframes(video_id, keyframes)
        
        processing_status[video_id].status = "completed"
        processing_status[video_id].progress = 100
        processing_status[video_id].message = "Processing complete"
        processing_status[video_id].updated_at = datetime.utcnow()
        
        print(f"✅ Video processing completed successfully for {video_id}")
        
    except Exception as e:
        print(f"❌ Video processing failed for {video_id}: {str(e)}")
        import traceback
        traceback.print_exc()
        processing_status[video_id].status = "failed"
        processing_status[video_id].message = f"Processing failed: {str(e)}"
        processing_status[video_id].updated_at = datetime.utcnow()


async def process_uploaded_file_background(video_id: str, file_path: str):
    """Background task to process uploaded video file."""
    try:
        processing_status[video_id].status = "processing"
        processing_status[video_id].progress = 30
        processing_status[video_id].message = "Processing uploaded video"
        
        # Process video
        transcript, keyframes = get_video_processor().process_video_complete(video_id)
        
        processing_status[video_id].progress = 90
        processing_status[video_id].message = "Saving results"
        
        # Save results
        get_video_processor().save_transcript(video_id, transcript)
        get_video_processor().save_keyframes(video_id, keyframes)
        
        processing_status[video_id].status = "completed"
        processing_status[video_id].progress = 100
        processing_status[video_id].message = "Processing complete"
        processing_status[video_id].updated_at = datetime.utcnow()
        
        print(f"✅ File processing completed successfully for {video_id}")
        
    except Exception as e:
        print(f"❌ File processing failed for {video_id}: {str(e)}")
        import traceback
        traceback.print_exc()
        processing_status[video_id].status = "failed"
        processing_status[video_id].message = f"Processing failed: {str(e)}"
        processing_status[video_id].updated_at = datetime.utcnow()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
