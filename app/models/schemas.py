from typing import List, Optional, Union, Literal
from pydantic import BaseModel, Field
from datetime import datetime


class VideoMetadata(BaseModel):
    id: str
    title: str
    duration_seconds: int
    url: Optional[str] = None


class TranscriptSegment(BaseModel):
    start: float
    end: float
    text: str
    speaker: Optional[str] = None


class SlideKeyframe(BaseModel):
    ts: float
    label: Optional[str] = None
    ocr_text: Optional[str] = None


class StudentProfile(BaseModel):
    name: str
    age_band: str
    goals: List[str]
    interests: List[str]
    background_knowledge: Literal["novice", "intermediate", "advanced"]
    strengths: List[str]
    weaknesses: List[str]
    learning_style: List[Literal["visual", "verbal", "hands_on", "example_first"]]
    language_pref: str = "en-US"
    constraints: Optional[str] = None


class EvidenceSnippet(BaseModel):
    ts_start: float
    ts_end: float
    quote: str


class GlossaryTerm(BaseModel):
    term: str
    definition: str


class StudyGuideSegment(BaseModel):
    title: str
    start_sec: float
    end_sec: float
    why_this_matters: str
    key_points: List[str]
    explanation: str
    analogy_or_example: str
    glossary: List[GlossaryTerm]
    slide_ref: Optional[str] = None
    evidence_snippets: List[EvidenceSnippet]


class WorkedExample(BaseModel):
    title: str
    start_sec: float
    end_sec: float
    steps: List[str]
    common_mistakes: List[str]


class MisconceptionFix(BaseModel):
    misconception: str
    fix: str
    minute_hint: float


class PracticeResource(BaseModel):
    label: str
    start_sec: float
    end_sec: float


class PracticePlan(BaseModel):
    time_budget_minutes: int
    today: List[str]
    this_week: List[str]
    resources: List[PracticeResource]


class QuizQuestion(BaseModel):
    type: Literal["mcq", "short"]
    question: str
    choices: Optional[List[str]] = None
    answer: Union[str, List[str]]
    answer_guide: Optional[str] = None
    rationale: Optional[str] = None


class FollowUpTopic(BaseModel):
    topic: str
    recommended_timestamps: List[dict]  # {start_sec, end_sec}


class PersonalizedStudyGuide(BaseModel):
    video_id: str
    student_name: str
    personalization_summary: str
    duration_seconds: int
    reading_time_minutes: int
    high_level_overview: List[str] = Field(..., min_items=3, max_items=6)
    segments: List[StudyGuideSegment]
    worked_examples: List[WorkedExample]
    misconceptions_and_fixes: List[MisconceptionFix]
    practice_plan: PracticePlan
    quiz: List[QuizQuestion]
    follow_up: List[FollowUpTopic]
    safety_notes: str


class ProcessVideoRequest(BaseModel):
    video_metadata: VideoMetadata
    transcript: List[TranscriptSegment]
    slides_or_keyframes: Optional[List[SlideKeyframe]] = None
    student_profile: StudentProfile
    task: Literal["overview", "study_guide", "exam_prep"] = "study_guide"


class VideoUploadResponse(BaseModel):
    video_id: str
    status: str
    message: str
    metadata: Optional[VideoMetadata] = None


class ProcessingStatus(BaseModel):
    video_id: str
    status: Literal["uploaded", "processing", "transcribing", "segmenting", "generating", "completed", "failed"]
    progress: int  # 0-100
    message: str
    created_at: datetime
    updated_at: datetime
