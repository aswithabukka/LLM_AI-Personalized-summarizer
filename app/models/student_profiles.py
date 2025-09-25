from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime


class AcademicPerformance(BaseModel):
    grades: str = Field(..., description="Current grade performance (e.g., 'A's and B's', 'C's and D's')")
    assessment_scores: str = Field(..., description="Standardized test performance")
    attendance: str = Field(..., description="Attendance rate and patterns")


class DetailedStudentProfile(BaseModel):
    """Enhanced student profile with comprehensive information"""
    
    # Basic Information
    profile_id: str = Field(..., description="Unique identifier for the profile")
    name: str = Field(..., description="Student's full name")
    img: Optional[str] = Field(None, description="Profile image path")
    grade: str = Field(..., description="Current grade level (e.g., '8th Grade', 'College Sophomore')")
    school_type: str = Field(..., description="Type of educational institution")
    
    # Academic Information
    specialties: str = Field(..., description="Learning specialties and preferred subjects")
    academic_performance: AcademicPerformance
    
    # Goals and Challenges
    goals: List[str] = Field(..., description="Academic and personal goals")
    challenges: List[str] = Field(..., description="Current challenges and obstacles")
    interests: str = Field(..., description="Personal interests and hobbies")
    
    # Learning Preferences (from original model)
    background_knowledge: str = Field(default="intermediate", description="novice, intermediate, or advanced")
    learning_style: List[str] = Field(default=["visual"], description="Preferred learning styles")
    language_pref: str = Field(default="en-US", description="Language preference")
    
    # Metadata
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class StudentProfileSummary(BaseModel):
    """AI-generated summary of student profile for personalization"""
    
    profile_id: str
    student_name: str
    learning_approach: str = Field(..., description="Recommended learning approach")
    personalization_strategy: str = Field(..., description="How to personalize content")
    key_motivators: List[str] = Field(..., description="What motivates this student")
    content_adaptations: List[str] = Field(..., description="How to adapt content")
    analogy_themes: List[str] = Field(..., description="Themes for analogies and examples")
    difficulty_level: str = Field(..., description="Appropriate difficulty level")
    engagement_tactics: List[str] = Field(..., description="Ways to keep student engaged")


class ProfileUploadRequest(BaseModel):
    """Request model for uploading student profiles"""
    profiles: List[DetailedStudentProfile]


class ProfileUploadResponse(BaseModel):
    """Response model for profile upload"""
    success: bool
    message: str
    uploaded_count: int
    profile_ids: List[str]
