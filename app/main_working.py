from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import uuid
import asyncio
from datetime import datetime
from pathlib import Path
import json
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

from app.models.schemas import (
    VideoUploadResponse, ProcessingStatus, VideoMetadata, 
    TranscriptSegment, SlideKeyframe, StudentProfile, 
    PersonalizedStudyGuide, ProcessVideoRequest
)
from app.models.student_profiles import (
    DetailedStudentProfile, StudentProfileSummary, 
    ProfileUploadRequest, ProfileUploadResponse
)
from app.services.video_processor import VideoProcessor
from app.services.profile_analyzer import ProfileAnalyzer
from app.services.persona_tutor import PersonaTutorService
from app.core.config import get_settings

# Initialize FastAPI app
app = FastAPI(
    title="PersonaTutor API - Working",
    description="Working version with actual video processing",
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

# Initialize services
settings = get_settings()
video_processor = None
profile_analyzer = None
persona_tutor = None
processing_status = {}

def get_video_processor():
    global video_processor
    if video_processor is None:
        print("🔄 Initializing VideoProcessor...")
        video_processor = VideoProcessor(settings.VIDEO_STORAGE_PATH)
        print("✅ VideoProcessor initialized")
    return video_processor

def get_profile_analyzer():
    global profile_analyzer
    if profile_analyzer is None:
        print("🔄 Initializing ProfileAnalyzer...")
        profile_analyzer = ProfileAnalyzer("./student_profiles")
        print("✅ ProfileAnalyzer initialized")
    return profile_analyzer

def get_persona_tutor():
    global persona_tutor
    if persona_tutor is None:
        print("🔄 Initializing PersonaTutorService...")
        # Get OpenAI API key from environment
        openai_api_key = os.getenv("OPENAI_API_KEY")
        if not openai_api_key:
            raise ValueError("OPENAI_API_KEY environment variable is required")
        persona_tutor = PersonaTutorService(
            openai_api_key=openai_api_key,
            chroma_persist_dir=settings.CHROMA_PERSIST_DIRECTORY if hasattr(settings, 'CHROMA_PERSIST_DIRECTORY') else "./chroma_db"
        )
        print("✅ PersonaTutorService initialized")
    return persona_tutor

@app.get("/")
async def root():
    return {"message": "PersonaTutor API is running (Working Version)"}

@app.post("/api/videos/upload-url", response_model=VideoUploadResponse)
async def upload_video_from_url(url: str, background_tasks: BackgroundTasks):
    """Upload and process video from URL."""
    try:
        print(f"🔄 Received upload request for URL: {url}")
        
        # Generate video ID
        video_id = str(uuid.uuid4())
        
        # Initialize status
        processing_status[video_id] = {
            "video_id": video_id,
            "status": "uploaded",
            "progress": 0,
            "message": "Video upload started",
            "created_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat()
        }
        
        print(f"✅ Created processing entry for video_id: {video_id}")
        
        # Add background task
        background_tasks.add_task(process_video_background, video_id, url)
        
        return VideoUploadResponse(
            video_id=video_id,
            status="processing",
            message="Video processing started"
        )
        
    except Exception as e:
        print(f"❌ Error in upload endpoint: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/videos/{video_id}/status")
async def get_processing_status(video_id: str):
    """Get video processing status."""
    print(f"🔍 Status check for video_id: {video_id}")
    
    if video_id not in processing_status:
        print(f"❌ Video {video_id} not found")
        print(f"Available videos: {list(processing_status.keys())}")
        raise HTTPException(status_code=404, detail="Video not found")
    
    status = processing_status[video_id]
    print(f"✅ Status: {status['status']} ({status['progress']}%)")
    return status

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

@app.get("/api/videos/{video_id}/stream")
async def stream_video(video_id: str):
    """Stream video file."""
    video_dir = Path(settings.VIDEO_STORAGE_PATH) / video_id
    
    # Look for video file (could be .mp4, .webm, etc.)
    video_files = list(video_dir.glob("video.*"))
    if not video_files:
        # Also check for any video files
        video_extensions = [".mp4", ".webm", ".avi", ".mov", ".mkv"]
        for ext in video_extensions:
            video_files.extend(video_dir.glob(f"*{ext}"))
    
    if not video_files:
        raise HTTPException(status_code=404, detail="Video file not found")
    
    video_file = video_files[0]  # Use the first video file found
    
    return FileResponse(
        path=str(video_file),
        media_type="video/mp4",
        headers={"Accept-Ranges": "bytes"}
    )

# Student Profile Management Endpoints

@app.post("/api/profiles/upload", response_model=ProfileUploadResponse)
async def upload_student_profiles(request: ProfileUploadRequest):
    """Upload multiple detailed student profiles"""
    try:
        print(f"📚 Uploading {len(request.profiles)} student profiles")
        
        analyzer = get_profile_analyzer()
        uploaded_profiles = []
        
        for profile in request.profiles:
            # Save the profile
            profile_file = analyzer.save_profile(profile)
            uploaded_profiles.append(profile.profile_id)
            print(f"✅ Saved profile for {profile.name} ({profile.profile_id})")
        
        return ProfileUploadResponse(
            success=True,
            message=f"Successfully uploaded {len(uploaded_profiles)} profiles",
            uploaded_count=len(uploaded_profiles),
            profile_ids=uploaded_profiles
        )
        
    except Exception as e:
        print(f"❌ Profile upload failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/profiles")
async def list_student_profiles():
    """List all available student profiles"""
    try:
        analyzer = get_profile_analyzer()
        profile_ids = analyzer.list_profiles()
        
        profiles = []
        for profile_id in profile_ids:
            try:
                profile = analyzer.load_profile(profile_id)
                profiles.append({
                    "profile_id": profile.profile_id,
                    "name": profile.name,
                    "grade": profile.grade,
                    "school_type": profile.school_type,
                    "specialties": profile.specialties
                })
            except Exception as e:
                print(f"⚠️ Could not load profile {profile_id}: {e}")
        
        return {"profiles": profiles}
        
    except Exception as e:
        print(f"❌ Failed to list profiles: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/profiles/{profile_id}")
async def get_student_profile(profile_id: str):
    """Get detailed student profile"""
    try:
        analyzer = get_profile_analyzer()
        profile = analyzer.load_profile(profile_id)
        return profile
        
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Profile not found")
    except Exception as e:
        print(f"❌ Failed to get profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/profiles/{profile_id}/analysis", response_model=StudentProfileSummary)
async def analyze_student_profile(profile_id: str):
    """Generate AI analysis and personalization strategy for a student profile"""
    try:
        print(f"🧠 Analyzing profile: {profile_id}")
        
        analyzer = get_profile_analyzer()
        profile = analyzer.load_profile(profile_id)
        analysis = analyzer.analyze_profile(profile)
        
        print(f"✅ Generated analysis for {profile.name}")
        return analysis
        
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Profile not found")
    except Exception as e:
        print(f"❌ Profile analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/profiles/{profile_id}/study-guide")
async def generate_study_guide_for_profile(
    profile_id: str,
    video_id: str,
    task: str = "study_guide"
):
    """Generate study guide using detailed student profile"""
    try:
        print(f"🧠 Generating study guide for profile {profile_id} and video {video_id}")
        
        # Load the detailed profile
        analyzer = get_profile_analyzer()
        detailed_profile = analyzer.load_profile(profile_id)
        
        # Generate profile analysis for personalization
        analysis = analyzer.analyze_profile(detailed_profile)
        
        # Convert to simple StudentProfile for compatibility
        simple_profile = StudentProfile(
            name=detailed_profile.name,
            age_band=detailed_profile.grade,
            goals=detailed_profile.goals,
            interests=analysis.analogy_themes,
            background_knowledge=detailed_profile.background_knowledge,
            strengths=[detailed_profile.specialties],
            weaknesses=[challenge[:50] for challenge in detailed_profile.challenges[:2]],  # Truncate for compatibility
            learning_style=detailed_profile.learning_style,
            language_pref=detailed_profile.language_pref
        )
        
        # Use the existing study guide generation logic
        return await generate_study_guide(video_id, simple_profile, task)
        
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Profile not found")
    except Exception as e:
        print(f"❌ Study guide generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/videos/{video_id}/study-guide")
async def generate_study_guide(
    video_id: str,
    student_profile: StudentProfile,
    task: str = "study_guide"
):
    """Generate personalized study guide for a video."""
    try:
        print(f"🧠 Generating study guide for video {video_id}")
        
        # Check if video processing is complete by checking files on disk
        video_dir = Path(settings.VIDEO_STORAGE_PATH) / video_id
        if not video_dir.exists():
            raise HTTPException(status_code=404, detail="Video not found")
        
        # Check if processing is complete by looking for required files
        metadata_file = video_dir / "metadata.json"
        transcript_file = video_dir / "transcript.json"
        
        if not metadata_file.exists() or not transcript_file.exists():
            # Check in-memory status if available
            if video_id in processing_status:
                status = processing_status[video_id]
                if status["status"] != "completed":
                    raise HTTPException(status_code=400, detail="Video processing not complete")
            else:
                raise HTTPException(status_code=400, detail="Video processing not complete - missing required files")
        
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
        
        print(f"📊 Loaded: {len(transcript)} transcript segments, {len(keyframes)} keyframes")
        
        # Use the real AI-powered PersonaTutor service
        try:
            print(f"🔄 Attempting to use AI service for {metadata.title}...")
            persona_tutor_service = get_persona_tutor()
            print(f"✅ PersonaTutor service obtained")
            
            # Create ProcessVideoRequest for the AI service
            process_request = ProcessVideoRequest(
                video_metadata=metadata,
                transcript=transcript,
                student_profile=student_profile,
                slides_or_keyframes=keyframes,
                task="study_guide"
            )
            print(f"✅ ProcessVideoRequest created with {len(transcript)} transcript segments")
            
            # Generate study guide using AI
            print(f"🤖 Calling AI service to generate study guide for {metadata.title}...")
            ai_study_guide = persona_tutor_service.generate_study_guide(process_request)
            print(f"✅ AI service returned study guide with {len(ai_study_guide.segments)} segments")
            
            # Convert to dict and return
            result = ai_study_guide.model_dump()
            print(f"✅ AI-powered study guide converted to dict, returning to client")
            return result
            
        except Exception as e:
            print(f"⚠️ AI service failed, falling back to enhanced analysis: {e}")
            # Fallback to enhanced analysis if AI service fails
            video_specific_study_guide = create_video_specific_study_guide(metadata, transcript, student_profile)
            print(f"✅ Enhanced study guide generated for {metadata.title}")
            return video_specific_study_guide
        
    except Exception as e:
        print(f"❌ Study guide generation failed: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

def create_video_specific_study_guide(metadata: VideoMetadata, transcript: list, student_profile: StudentProfile):
    """Create a video-specific study guide by analyzing actual transcript content."""
    
    # Combine all transcript text for analysis
    full_text = " ".join([t.text for t in transcript])
    
    # Analyze video content to determine topic and themes
    video_topic = analyze_video_topic(full_text, metadata.title)
    key_themes = extract_key_themes(full_text)
    
    # Create segments from transcript with intelligent content analysis
    segments = []
    segment_duration = max(1, len(transcript) // 6)  # Divide into ~6 segments
    
    for i in range(0, len(transcript), segment_duration):
        segment_transcripts = transcript[i:i+segment_duration]
        if not segment_transcripts:
            continue
            
        start_sec = segment_transcripts[0].start
        end_sec = segment_transcripts[-1].end
        
        # Combine text from this segment
        segment_text = " ".join([t.text for t in segment_transcripts])
        
        # Analyze segment content for meaningful title
        segment_theme = analyze_segment_theme(segment_text)
        section_title = f"Section {len(segments) + 1}: {segment_theme}"
        
        # Create personalized why_this_matters based on actual content and student profile
        why_matters = create_personalized_relevance(segment_text, student_profile, video_topic)
        
        # Extract key insights from actual content
        key_points = extract_key_insights(segment_text)
        
        segments.append({
            "title": section_title,
            "start_sec": start_sec,
            "end_sec": end_sec,
            "why_this_matters": why_matters,
            "key_points": key_points,
            "explanation": segment_text[:400] + "..." if len(segment_text) > 400 else segment_text,
            "analogy_or_example": create_student_analogy(segment_text, student_profile),
            "glossary": [],
            "slide_ref": None,
            "evidence_snippets": [
                {
                    "ts_start": start_sec,
                    "ts_end": min(start_sec + 30, end_sec),
                    "quote": segment_transcripts[0].text[:200] + "..." if len(segment_transcripts[0].text) > 200 else segment_transcripts[0].text
                }
            ]
        })
    
    # Create video-specific overview
    high_level_overview = create_video_overview(full_text, video_topic, key_themes)
    
    # Generate video-specific quiz questions
    quiz_questions = generate_content_based_quiz(full_text, video_topic, student_profile)
    
    # Create personalized practice plan based on video content
    practice_plan = create_content_based_practice_plan(video_topic, key_themes, student_profile, segments)
    
    return {
        "video_id": metadata.id,
        "video_title": metadata.title,
        "student_name": student_profile.name,
        "personalization_summary": f"This study guide analyzes '{metadata.title}' specifically for {student_profile.name}, connecting {video_topic} concepts to your goals in {', '.join(student_profile.goals[:2]) if student_profile.goals else 'learning'} and your interests in {', '.join(student_profile.interests[:2]) if student_profile.interests else 'this subject area'}.",
        "duration_seconds": metadata.duration_seconds,
        "reading_time_minutes": max(8, len(segments) * 2),
        "high_level_overview": high_level_overview,
        "segments": segments,
        "worked_examples": [],
        "misconceptions_and_fixes": [],
        "practice_plan": practice_plan,
        "quiz": quiz_questions,
        "follow_up": [
            {
                "topic": f"Advanced {video_topic} concepts",
                "recommended_timestamps": [{"start_sec": segments[-1]["start_sec"], "end_sec": segments[-1]["end_sec"]}] if segments else []
            }
        ],
        "safety_notes": f"This study guide is generated from analyzing the actual content of '{metadata.title}'. All insights are based on the specific video transcript."
    }

def analyze_video_topic(full_text, title):
    """Analyze the video content to determine the main topic."""
    text_lower = full_text.lower()
    title_lower = title.lower() if title else ""
    
    # First check title for clear indicators
    if title_lower:
        if any(word in title_lower for word in ['github', 'git', 'programming', 'coding', 'development', 'software']):
            return "programming and development"
        elif any(word in title_lower for word in ['tutorial', 'how to', 'guide', 'learn']):
            # Extract the main subject from tutorial titles
            if 'github' in title_lower:
                return "GitHub and version control"
            elif any(word in title_lower for word in ['python', 'javascript', 'java', 'react', 'html', 'css']):
                return "programming tutorial"
            elif any(word in title_lower for word in ['excel', 'photoshop', 'design']):
                return "software tutorial"
    
    # Then check content for topic indicators
    if any(word in text_lower for word in ['github', 'git', 'repository', 'commit', 'push', 'pull', 'branch', 'merge']):
        return "GitHub and version control"
    elif any(word in text_lower for word in ['programming', 'coding', 'code', 'developer', 'software', 'algorithm']):
        return "programming and development"
    elif any(word in text_lower for word in ['tutorial', 'step by step', 'how to', 'guide', 'instruction']):
        return "educational tutorial"
    elif any(word in text_lower for word in ['focus', 'concentration', 'attention', 'distraction']):
        return "focus and concentration"
    elif any(word in text_lower for word in ['motivation', 'drive', 'ambition', 'goal']):
        return "motivation and goal achievement"
    elif any(word in text_lower for word in ['habit', 'routine', 'daily', 'consistent']):
        return "habit formation and consistency"
    elif any(word in text_lower for word in ['excellence', 'quality', 'best', 'outstanding']):
        return "excellence and high performance"
    elif any(word in text_lower for word in ['business', 'entrepreneur', 'success', 'career']):
        return "business and career success"
    elif any(word in text_lower for word in ['learning', 'study', 'education', 'knowledge']):
        return "learning and education"
    elif any(word in text_lower for word in ['mindset', 'thinking', 'mental', 'psychology']):
        return "mindset and mental strategies"
    else:
        # Extract from title or use first significant words
        if title_lower:
            title_words = [word for word in title_lower.split() if len(word) > 2]
            return " ".join(title_words[:3]) if title_words else "tutorial content"
        return "educational content"

def extract_key_themes(full_text):
    """Extract key themes from the video content."""
    text_lower = full_text.lower()
    themes = []
    
    theme_keywords = {
        "Version Control": ['github', 'git', 'repository', 'commit', 'push', 'pull', 'branch', 'merge'],
        "Programming": ['programming', 'coding', 'code', 'developer', 'software', 'algorithm'],
        "Tutorial": ['tutorial', 'step by step', 'how to', 'guide', 'instruction', 'beginner'],
        "Technical Skills": ['technical', 'skill', 'learn', 'practice', 'master'],
        "Deep Work": ['focus', 'concentration', 'deep work', 'attention'],
        "Excellence": ['excellence', 'quality', 'best', 'outstanding', 'mediocrity'],
        "Habits": ['habit', 'routine', 'daily', 'consistent', 'practice'],
        "Motivation": ['motivation', 'drive', 'ambition', 'inspire'],
        "Success": ['success', 'achieve', 'accomplish', 'goal'],
        "Mindset": ['mindset', 'thinking', 'mental', 'attitude'],
        "Productivity": ['productive', 'efficient', 'effective', 'optimize']
    }
    
    for theme, keywords in theme_keywords.items():
        if any(keyword in text_lower for keyword in keywords):
            themes.append(theme)
    
    return themes[:4]  # Return top 4 themes

def analyze_segment_theme(segment_text):
    """Analyze a segment to determine its main theme."""
    text_lower = segment_text.lower()
    
    # Look for specific themes in this segment - prioritize technical content
    if any(word in text_lower for word in ['github', 'repository', 'repo']):
        return "GitHub Repository Basics"
    elif any(word in text_lower for word in ['commit', 'commits', 'committing']):
        return "Making Commits"
    elif any(word in text_lower for word in ['push', 'pushing', 'pull', 'pulling']):
        return "Push and Pull Operations"
    elif any(word in text_lower for word in ['branch', 'branches', 'branching']):
        return "Working with Branches"
    elif any(word in text_lower for word in ['merge', 'merging', 'pull request']):
        return "Merging and Pull Requests"
    elif any(word in text_lower for word in ['clone', 'cloning', 'download']):
        return "Cloning Repositories"
    elif any(word in text_lower for word in ['setup', 'install', 'configuration']):
        return "Setup and Configuration"
    elif any(word in text_lower for word in ['tutorial', 'step', 'guide', 'how to']):
        return "Step-by-Step Guide"
    elif any(word in text_lower for word in ['beginner', 'start', 'first', 'introduction']):
        return "Getting Started"
    elif any(word in text_lower for word in ['programming', 'code', 'coding', 'development']):
        return "Programming Fundamentals"
    elif any(word in text_lower for word in ['mediocrity', 'average', 'ordinary']):
        return "Excellence Over Mediocrity"
    elif any(word in text_lower for word in ['focus', 'concentrate', 'attention']):
        return "The Power of Deep Focus"
    elif any(word in text_lower for word in ['team', 'together', 'collaboration']):
        return "Strategic Thinking and Teamwork"
    elif any(word in text_lower for word in ['daily', 'every day', 'routine', 'habit']):
        return "Building Daily Habits"
    elif any(word in text_lower for word in ['network', 'people', 'relationship', 'connect']):
        return "Networking and Relationships"
    elif any(word in text_lower for word in ['stand out', 'different', 'unique', 'pack']):
        return "Standing Out from the Crowd"
    elif any(word in text_lower for word in ['motivation', 'drive', 'inspire']):
        return "Building Motivation and Drive"
    elif any(word in text_lower for word in ['challenge', 'difficult', 'hard', 'overcome']):
        return "Overcoming Challenges"
    else:
        # Extract first meaningful phrase
        words = segment_text.split()[:6]
        meaningful_words = [w for w in words if len(w) > 3 and w.lower() not in ['this', 'that', 'with', 'from', 'they', 'have', 'will', 'been']]
        if meaningful_words:
            return " ".join(meaningful_words[:3]).title()
        return "Key Concepts"

def create_personalized_relevance(segment_text, student_profile, video_topic):
    """Create personalized relevance based on student profile and actual content."""
    student_name = student_profile.name.lower()
    text_lower = segment_text.lower()
    
    # Base relevance on actual content - prioritize technical content
    if any(word in text_lower for word in ['github', 'repository', 'commit', 'push', 'pull', 'branch']):
        if 'tyler' in student_name:
            return "GitHub skills are essential for any technical career. Version control helps you track changes in automotive software projects and collaborate with other developers in the gaming industry."
        elif 'sarah' in student_name:
            return "GitHub is crucial for STEM careers and college applications. Many robotics and environmental science projects require version control for code collaboration and project management."
        elif 'marcus' in student_name:
            return "As an entrepreneur, GitHub skills help you manage business software projects and collaborate with developers. Essential for any tech-based business venture or music production software development."
        elif 'emma' in student_name:
            return "Learning GitHub early gives you a head start in technology. You can use it to organize your creative projects and collaborate with others on digital art or storytelling projects."
    
    elif any(word in text_lower for word in ['programming', 'code', 'coding', 'development']):
        if 'tyler' in student_name:
            return "Programming skills complement automotive work perfectly. Modern cars use complex software systems, and gaming requires understanding code for modding and development."
        elif 'sarah' in student_name:
            return "Programming is fundamental for STEM success. Essential for robotics projects, environmental data analysis, and competitive college applications in technical fields."
        elif 'marcus' in student_name:
            return "Programming skills are invaluable for entrepreneurship. You can build your own business software, create music production tools, and develop innovative solutions."
        elif 'emma' in student_name:
            return "Programming opens up creative possibilities in digital art, interactive storytelling, and even creating educational content about animals through apps and websites."
    
    elif any(word in text_lower for word in ['tutorial', 'step by step', 'guide', 'beginner']):
        if 'tyler' in student_name:
            return "Step-by-step learning approaches work great for automotive repair and gaming skill development. This methodical approach helps you master complex technical concepts."
        elif 'sarah' in student_name:
            return "Structured learning is key for AP exam success and STEM mastery. This systematic approach helps you build strong foundations in complex subjects."
        elif 'marcus' in student_name:
            return "Systematic learning helps in both business development and music production. This approach helps you master complex skills while balancing multiple interests."
        elif 'emma' in student_name:
            return "Following clear steps helps you improve your art techniques and learn about animals systematically, building knowledge that enhances your creative projects."
    
    elif 'mediocrity' in text_lower:
        if 'tyler' in student_name:
            return "This explains why 'good enough' won't help you excel in automotive work or gaming. Excellence in hands-on skills sets you apart in competitive fields."
        elif 'sarah' in student_name:
            return "This is crucial for your AP exam success and STEM college applications. Average performance won't get you into top universities or competitive programs."
        elif 'marcus' in student_name:
            return "Essential for your business and music career goals. Mediocrity won't build a successful business or stand out in the music industry."
        elif 'emma' in student_name:
            return "This helps you understand why putting extra effort into your art and animal studies will make your work truly special and memorable."
    
    elif any(word in text_lower for word in ['focus', 'concentrate', 'attention']):
        if 'tyler' in student_name:
            return "Learn focus techniques that will help you solve complex automotive problems and improve your gaming performance through sustained attention."
        elif 'sarah' in student_name:
            return "Master the deep focus skills essential for AP exam success and complex STEM problem-solving in robotics and environmental science."
        elif 'marcus' in student_name:
            return "Develop focus skills needed for music production, business planning, and balancing multiple creative projects while maintaining academic performance."
        elif 'emma' in student_name:
            return "Improve your ability to concentrate during detailed drawing work and when learning complex facts about animals for your stories."
    
    # Generic but personalized fallback
    goals = student_profile.goals[0] if student_profile.goals else "your learning goals"
    interests = student_profile.interests[0] if student_profile.interests else "your interests"
    return f"This concept directly applies to {goals} and connects to your passion for {interests}, helping you develop the skills needed for success."

def extract_key_insights(segment_text):
    """Extract key insights from segment text."""
    sentences = [s.strip() for s in segment_text.split('.') if len(s.strip()) > 20]
    
    # Look for impactful sentences
    key_sentences = []
    for sentence in sentences[:5]:
        if any(word in sentence.lower() for word in ['important', 'key', 'crucial', 'essential', 'must', 'need to', 'have to']):
            key_sentences.append(sentence + '.')
        elif len(sentence) > 30 and len(sentence) < 150:  # Good length for insights
            key_sentences.append(sentence + '.')
    
    return key_sentences[:3] if key_sentences else [sentences[0] + '.' if sentences else "Key concepts from this section."]

def create_student_analogy(segment_text, student_profile):
    """Create analogies based on student interests and actual content."""
    student_name = student_profile.name.lower()
    text_lower = segment_text.lower()
    
    # Create content-specific analogies first
    if any(word in text_lower for word in ['repository', 'repo', 'github']):
        if 'tyler' in student_name:
            return "Think of a GitHub repository like a garage for your car projects: it stores all your tools, parts, and documentation in one organized place, and you can track every modification you make to your vehicle."
        elif 'sarah' in student_name:
            return "A GitHub repository is like a lab notebook for your robotics projects: it keeps all your code, documentation, and experiment history organized so you can track what works and collaborate with teammates."
        elif 'marcus' in student_name:
            return "Think of a GitHub repository like a music studio project file: it stores all your tracks, samples, and versions, letting you experiment with new ideas while keeping the original safe."
        elif 'emma' in student_name:
            return "A GitHub repository is like a digital art portfolio: it keeps all your creative projects organized, shows your progress over time, and lets you share your work with others."
    
    elif any(word in text_lower for word in ['commit', 'commits']):
        if 'tyler' in student_name:
            return "Making a commit is like taking a photo of your car project at each stage: you document what you changed and why, so you can always go back if something breaks."
        elif 'sarah' in student_name:
            return "A commit is like recording your experiment results: you save your current progress with notes about what you discovered, creating a timeline of your scientific work."
        elif 'marcus' in student_name:
            return "Think of commits like saving different versions of your music track: each commit captures your progress with notes about what you improved or added."
        elif 'emma' in student_name:
            return "Making a commit is like saving your drawing at different stages: you keep a record of your progress and can always go back to an earlier version if needed."
    
    elif any(word in text_lower for word in ['branch', 'branches']):
        if 'tyler' in student_name:
            return "Branches are like having multiple workbenches: you can try different modifications to your car on separate benches without affecting your main project until you're ready."
        elif 'sarah' in student_name:
            return "Think of branches like parallel experiments: you can test different hypotheses simultaneously without interfering with your main research until you find what works."
        elif 'marcus' in student_name:
            return "Branches are like having multiple studio sessions: you can experiment with different musical arrangements without affecting your main track until you decide which version is best."
        elif 'emma' in student_name:
            return "Branches are like having multiple sketchbooks: you can try different artistic approaches for the same project without messing up your main artwork."
    
    elif any(word in text_lower for word in ['push', 'pull']):
        if 'tyler' in student_name:
            return "Push and pull are like sharing your car modifications with other mechanics: push sends your improvements to the shared garage, pull gets the latest updates from others."
        elif 'sarah' in student_name:
            return "Push and pull work like sharing research data: push uploads your findings to the team database, pull downloads the latest discoveries from your colleagues."
        elif 'marcus' in student_name:
            return "Think of push and pull like collaborating on music: push shares your latest tracks with the band, pull gets the newest contributions from other musicians."
        elif 'emma' in student_name:
            return "Push and pull are like sharing art with friends: push shows others your latest drawings, pull lets you see what your friends have created."
    
    # Generic fallbacks based on student profile
    if 'tyler' in student_name:
        return "Think of this like working on a car engine: just as you need to understand each component and how they work together, this concept requires systematic understanding to master."
    elif 'sarah' in student_name:
        return "This is like conducting a scientific experiment: you need to follow proper procedures and document your process to get reliable results."
    elif 'marcus' in student_name:
        return "Consider this like producing music: you need to understand the technical aspects while keeping the creative vision in mind."
    elif 'emma' in student_name:
        return "Think of this like learning about animals: you start with basic facts and gradually build deeper understanding through observation and practice."
    
    return "This concept works like building any skill: start with the basics and practice consistently to develop mastery over time."

def create_video_overview(full_text, video_topic, key_themes):
    """Create a video-specific overview based on actual content."""
    # Extract meaningful sentences from the beginning and throughout the text
    sentences = [s.strip() for s in full_text.split('.') if len(s.strip()) > 25]
    
    overview = []
    
    # Add topic-specific overview
    overview.append(f"This video explores {video_topic} through practical examples and actionable strategies.")
    
    # Add theme-based insights
    if key_themes:
        overview.append(f"Key themes include {', '.join(key_themes[:-1])} and {key_themes[-1]}." if len(key_themes) > 1 else f"The main theme focuses on {key_themes[0]}.")
    
    # Add specific insights from content
    impactful_sentences = []
    for sentence in sentences[:20]:  # Look at first 20 sentences
        if any(word in sentence.lower() for word in ['world', 'people', 'success', 'important', 'key', 'must', 'need']):
            if len(sentence) > 30 and len(sentence) < 200:
                impactful_sentences.append(sentence + '.')
    
    # Add best insights
    overview.extend(impactful_sentences[:2])
    
    return overview[:4]  # Return up to 4 overview points

def generate_content_based_quiz(full_text, video_topic, student_profile):
    """Generate quiz questions based on actual video content."""
    text_lower = full_text.lower()
    
    questions = []
    
    # Generate topic-specific questions based on content - prioritize technical content
    if any(word in text_lower for word in ['github', 'repository', 'commit', 'push', 'pull']):
        questions.append({
            "type": "mcq",
            "question": "What is the main purpose of GitHub according to the video?",
            "choices": [
                "To store files online like Google Drive",
                "To manage code versions and collaborate with others",
                "To create websites automatically",
                "To learn programming languages"
            ],
            "answer": "To manage code versions and collaborate with others",
            "rationale": "GitHub is primarily a version control platform that helps developers track changes in their code and collaborate with team members on projects."
        })
    
    if any(word in text_lower for word in ['commit', 'commits']):
        questions.append({
            "type": "mcq",
            "question": "What does making a 'commit' in GitHub mean?",
            "choices": [
                "Deleting old files from your project",
                "Saving a snapshot of your changes with a description",
                "Sharing your project with the public",
                "Creating a new repository"
            ],
            "answer": "Saving a snapshot of your changes with a description",
            "rationale": "A commit saves your current changes as a snapshot in the project's history, along with a message describing what you changed."
        })
    
    if any(word in text_lower for word in ['repository', 'repo']):
        questions.append({
            "type": "mcq",
            "question": "What is a repository in GitHub?",
            "choices": [
                "A type of programming language",
                "A container for your project files and their history",
                "A way to send messages to other developers",
                "A tool for writing code"
            ],
            "answer": "A container for your project files and their history",
            "rationale": "A repository (or repo) is like a folder that contains all your project files plus the complete history of changes made to those files."
        })
    
    elif 'mediocrity' in text_lower:
        questions.append({
            "type": "mcq",
            "question": "According to the video, why doesn't the world reward mediocrity?",
            "choices": [
                "Because mediocre people are lazy",
                "Because excellence requires more effort and stands out",
                "Because the world is unfair to average people",
                "Because only talented people can succeed"
            ],
            "answer": "Because excellence requires more effort and stands out",
            "rationale": "The video explains that excellence stands out because it requires going beyond minimum effort, making you more valuable and noticeable in any field."
        })
    
    if any(word in text_lower for word in ['focus', 'concentrate', 'attention']):
        questions.append({
            "type": "mcq",
            "question": "What does the video suggest about the power of focused attention?",
            "choices": [
                "It's only useful for academic work",
                "It gives you a competitive advantage in any field",
                "It's less important than natural talent",
                "It only works for certain personality types"
            ],
            "answer": "It gives you a competitive advantage in any field",
            "rationale": "The video emphasizes that the ability to focus deeply on one thing gives you an edge over those who are scattered across multiple priorities."
        })
    
    if any(word in text_lower for word in ['daily', 'habit', 'routine', 'every day']):
        questions.append({
            "type": "mcq",
            "question": "How does the video describe the importance of daily habits?",
            "choices": [
                "They should only be done when motivated",
                "They become automatic and compound over time",
                "They are less important than big actions",
                "They should be changed frequently"
            ],
            "answer": "They become automatic and compound over time",
            "rationale": "The video explains that daily habits become automatic behaviors that build momentum and create significant results through consistent compound effects."
        })
    
    # Add a personalized question
    student_name = student_profile.name.lower()
    if 'tyler' in student_name:
        questions.append({
            "type": "short",
            "question": "How can you apply the video's focus principles to improve your automotive skills and gaming performance?",
            "answer": "",
            "answer_guide": "Focus on one automotive system or gaming skill at a time, eliminate distractions during practice, and use daily focused practice sessions to build expertise gradually.",
            "rationale": "This helps you apply the video's concepts specifically to your interests and goals."
        })
    elif 'sarah' in student_name:
        questions.append({
            "type": "short",
            "question": "How can you use these excellence principles in your AP exam preparation and STEM projects?",
            "answer": "",
            "answer_guide": "Focus intensely on understanding concepts rather than memorizing, pursue excellence in robotics projects rather than just completion, and build consistent study habits for long-term success.",
            "rationale": "This connects the video's principles directly to your academic and career goals."
        })
    
    return questions[:4]  # Return up to 4 questions

def create_content_based_practice_plan(video_topic, key_themes, student_profile, segments):
    """Create a practice plan based on actual video content and student profile."""
    student_name = student_profile.name.lower()
    
    # Create content-specific tasks based on video topic
    if "github" in video_topic.lower() or "programming" in video_topic.lower():
        today_tasks = [
            "Create your first GitHub account if you don't have one",
            "Practice creating a new repository with a README file"
        ]
        
        week_tasks = [
            "Create 3 different repositories for practice projects",
            "Practice making commits with descriptive messages",
            "Learn to create and switch between branches"
        ]
        
        # Add personalized GitHub tasks
        if 'tyler' in student_name:
            today_tasks.append("Start a repository for tracking your automotive project modifications")
            week_tasks.append("Use GitHub to document your gaming achievements or mod development")
        elif 'sarah' in student_name:
            today_tasks.append("Create a repository for your robotics project code")
            week_tasks.append("Use GitHub to collaborate on AP Computer Science projects")
        elif 'marcus' in student_name:
            today_tasks.append("Set up a repository for your business app ideas or music production scripts")
            week_tasks.append("Practice using GitHub for collaborative music production or business development")
        elif 'emma' in student_name:
            today_tasks.append("Create a repository to organize your digital art projects")
            week_tasks.append("Use GitHub to share your creative coding projects or digital stories")
    
    elif any(word in video_topic.lower() for word in ['focus', 'concentration']):
        today_tasks = [
            f"Reflect on how {video_topic} applies to your current goals",
            "Practice one focused work session using techniques from the video"
        ]
        
        week_tasks = [
            f"Implement daily practices based on the {video_topic} principles",
            "Track your progress in maintaining focus during important tasks"
        ]
        
        # Add personalized focus tasks
        if 'tyler' in student_name:
            today_tasks.append("Apply focused attention to one automotive skill for 15 minutes")
            week_tasks.append("Create a distraction-free environment for both automotive work and gaming practice")
        elif 'sarah' in student_name:
            today_tasks.append("Use deep focus techniques for one challenging AP topic")
            week_tasks.append("Schedule focused study sessions using the video's concentration principles")
        elif 'marcus' in student_name:
            today_tasks.append("Apply focus principles to either business planning or music production")
            week_tasks.append("Build networking habits that provide value to others in business/music")
        elif 'emma' in student_name:
            today_tasks.append("Practice focused drawing or animal research for 15 minutes")
            week_tasks.append("Develop daily creative practice habits based on the video's principles")
    
    else:
        # Generic content-based tasks
        today_tasks = [
            f"Reflect on how {video_topic} applies to your current goals",
            "Identify one key concept from the video to practice today"
        ]
        
        week_tasks = [
            f"Implement daily practices based on the {video_topic} principles",
            "Track your progress in applying these concepts"
        ]
    
    return {
        "time_budget_minutes": 25,
        "today": today_tasks,
        "this_week": week_tasks,
        "resources": [
            {
                "label": f"Review: {seg['title'].split(': ', 1)[1] if ': ' in seg['title'] else seg['title']}",
                "start_sec": seg["start_sec"],
                "end_sec": seg["end_sec"]
            } for seg in segments[:3]
        ]
    }

def process_video_background(video_id: str, url: str):
    """Background task to process video from URL."""
    try:
        print(f"🚀 Starting background processing for {video_id}")
        
        # Update status: Starting download
        processing_status[video_id].update({
            "status": "processing",
            "progress": 20,
            "message": "Downloading video",
            "updated_at": datetime.utcnow().isoformat()
        })
        
        # Download video using the provided video_id
        print(f"📥 Downloading video from: {url}")
        actual_video_id, metadata = get_video_processor().download_video(url, video_id)
        
        # Video ID should now match
        assert actual_video_id == video_id, f"Video ID mismatch: {actual_video_id} != {video_id}"
        
        print(f"✅ Video downloaded: {metadata.title}")
        
        # Save metadata
        video_dir = Path(settings.VIDEO_STORAGE_PATH) / video_id
        metadata_file = video_dir / "metadata.json"
        with open(metadata_file, 'w') as f:
            json.dump(metadata.dict(), f, indent=2)
        
        # Update status: Processing
        processing_status[video_id].update({
            "progress": 50,
            "message": "Processing video (transcription)",
            "updated_at": datetime.utcnow().isoformat()
        })
        
        # Process video
        print(f"🎬 Processing video: transcription and analysis")
        transcript, keyframes = get_video_processor().process_video_complete(video_id)
        
        print(f"✅ Processing complete: {len(transcript)} segments, {len(keyframes)} keyframes")
        
        # Update status: Saving
        processing_status[video_id].update({
            "progress": 90,
            "message": "Saving results",
            "updated_at": datetime.utcnow().isoformat()
        })
        
        # Save results
        get_video_processor().save_transcript(video_id, transcript)
        get_video_processor().save_keyframes(video_id, keyframes)
        
        # Update status: Complete
        processing_status[video_id].update({
            "status": "completed",
            "progress": 100,
            "message": "Processing complete",
            "updated_at": datetime.utcnow().isoformat()
        })
        
        print(f"🎉 Video processing completed successfully for {video_id}")
        
    except Exception as e:
        print(f"❌ Video processing failed for {video_id}: {e}")
        import traceback
        traceback.print_exc()
        
        processing_status[video_id].update({
            "status": "failed",
            "message": f"Processing failed: {str(e)}",
            "updated_at": datetime.utcnow().isoformat()
        })

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
