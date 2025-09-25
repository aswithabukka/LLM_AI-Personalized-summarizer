from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uuid
from datetime import datetime

# Initialize FastAPI app
app = FastAPI(
    title="PersonaTutor API - Debug",
    description="Debug version for testing",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simple in-memory storage
processing_status = {}

@app.get("/")
async def root():
    return {"message": "PersonaTutor API is running (Debug Mode)"}

@app.post("/api/videos/upload-url")
async def upload_video_from_url_debug(url: str):
    """Debug version of video upload."""
    try:
        print(f"🔄 Received upload request for URL: {url}")
        
        # Generate a video ID
        video_id = str(uuid.uuid4())
        
        # Store initial status
        processing_status[video_id] = {
            "video_id": video_id,
            "status": "processing",
            "progress": 10,
            "message": "Video upload started",
            "created_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat()
        }
        
        print(f"✅ Created processing entry for video_id: {video_id}")
        
        return {
            "video_id": video_id,
            "status": "processing",
            "message": "Video processing started (debug mode)",
            "metadata": None
        }
        
    except Exception as e:
        print(f"❌ Error in upload endpoint: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/videos/{video_id}/status")
async def get_processing_status_debug(video_id: str):
    """Debug version of status check."""
    print(f"🔍 Status check for video_id: {video_id}")
    
    if video_id not in processing_status:
        print(f"❌ Video {video_id} not found in processing_status")
        print(f"Available video IDs: {list(processing_status.keys())}")
        raise HTTPException(status_code=404, detail="Video not found")
    
    status = processing_status[video_id]
    print(f"✅ Found status: {status}")
    return status

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
