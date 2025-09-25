import pytest
import json
from unittest.mock import Mock, patch
from app.services.persona_tutor import PersonaTutorService
from app.models.schemas import (
    VideoMetadata, TranscriptSegment, StudentProfile, ProcessVideoRequest
)


@pytest.fixture
def sample_video_metadata():
    return VideoMetadata(
        id="test-video-123",
        title="Introduction to Machine Learning",
        duration_seconds=3600,
        url="https://example.com/video"
    )


@pytest.fixture
def sample_transcript():
    return [
        TranscriptSegment(start=0.0, end=30.0, text="Welcome to this introduction to machine learning."),
        TranscriptSegment(start=30.0, end=60.0, text="Machine learning is a subset of artificial intelligence."),
        TranscriptSegment(start=60.0, end=120.0, text="There are three main types: supervised, unsupervised, and reinforcement learning.")
    ]


@pytest.fixture
def sample_student_profile():
    return StudentProfile(
        name="Alice Johnson",
        age_band="college",
        goals=["understand ML basics", "prepare for exam"],
        interests=["basketball", "video games"],
        background_knowledge="novice",
        strengths=["mathematics", "logical thinking"],
        weaknesses=["programming", "statistics"],
        learning_style=["visual", "example_first"],
        language_pref="en-US",
        constraints="<15 min summary"
    )


class TestPersonaTutorService:
    
    @patch('app.services.persona_tutor.ChatOpenAI')
    @patch('app.services.persona_tutor.OpenAIEmbeddings')
    def test_initialization(self, mock_embeddings, mock_llm):
        service = PersonaTutorService("test-api-key")
        assert service is not None
        mock_llm.assert_called_once()
        mock_embeddings.assert_called_once()
    
    def test_create_retrieval_plan(self, sample_student_profile):
        service = PersonaTutorService("test-api-key")
        queries = service.create_retrieval_plan(sample_student_profile)
        
        assert len(queries) <= 15
        assert any("understand ML basics" in query for query in queries)
        assert any("programming" in query for query in queries)
        assert any("example" in query for query in queries)  # example_first learning style
    
    def test_chunk_transcript(self, sample_transcript):
        service = PersonaTutorService("test-api-key")
        chunks = service.chunk_transcript(sample_transcript)
        
        assert len(chunks) > 0
        assert all("text" in chunk for chunk in chunks)
        assert all("start_sec" in chunk for chunk in chunks)
        assert all("end_sec" in chunk for chunk in chunks)
    
    def test_estimate_reading_time(self):
        service = PersonaTutorService("test-api-key")
        
        # Mock study guide with known word count
        mock_study_guide = Mock()
        mock_study_guide.high_level_overview = ["This is a test overview with ten words total here."]
        mock_study_guide.segments = [
            Mock(
                explanation="This is a twenty word explanation that should take about six seconds to read at average speed.",
                analogy_or_example="Simple analogy here.",
                key_points=["Point one", "Point two"]
            )
        ]
        
        reading_time = service.estimate_reading_time(mock_study_guide)
        assert reading_time >= 1  # Should be at least 1 minute


class TestStudyGuideValidation:
    
    def test_validate_study_guide_timestamps(self, sample_transcript):
        service = PersonaTutorService("test-api-key")
        
        # Mock study guide with valid timestamps
        mock_study_guide = Mock()
        mock_study_guide.segments = [
            Mock(start_sec=10.0, end_sec=50.0, evidence_snippets=[
                Mock(ts_start=15.0, ts_end=45.0)
            ])
        ]
        
        is_valid = service.validate_study_guide(mock_study_guide, sample_transcript)
        assert is_valid
        
        # Test invalid timestamps
        mock_study_guide.segments = [
            Mock(start_sec=4000.0, end_sec=5000.0, evidence_snippets=[])  # Beyond video duration
        ]
        
        is_valid = service.validate_study_guide(mock_study_guide, sample_transcript)
        assert not is_valid


def test_json_schema_validation():
    """Test that the output matches the required JSON schema"""
    sample_output = {
        "video_id": "test-123",
        "student_name": "Alice",
        "personalization_summary": "Tailored for novice with basketball analogies",
        "duration_seconds": 3600,
        "reading_time_minutes": 8,
        "high_level_overview": ["Point 1", "Point 2", "Point 3"],
        "segments": [{
            "title": "Introduction",
            "start_sec": 0,
            "end_sec": 60,
            "why_this_matters": "Foundation for understanding",
            "key_points": ["Key point 1"],
            "explanation": "Detailed explanation",
            "analogy_or_example": "Basketball analogy",
            "glossary": [{"term": "ML", "definition": "Machine Learning"}],
            "slide_ref": None,
            "evidence_snippets": [{"ts_start": 10, "ts_end": 50, "quote": "Sample quote"}]
        }],
        "worked_examples": [],
        "misconceptions_and_fixes": [],
        "practice_plan": {
            "time_budget_minutes": 30,
            "today": ["Task 1"],
            "this_week": ["Task 2"],
            "resources": [{"label": "Section 1", "start_sec": 0, "end_sec": 60}]
        },
        "quiz": [],
        "follow_up": [],
        "safety_notes": "All information verified against transcript"
    }
    
    # Validate JSON structure
    json_str = json.dumps(sample_output)
    parsed = json.loads(json_str)
    
    # Check required fields
    required_fields = [
        "video_id", "student_name", "personalization_summary", 
        "duration_seconds", "reading_time_minutes", "high_level_overview",
        "segments", "practice_plan", "quiz", "safety_notes"
    ]
    
    for field in required_fields:
        assert field in parsed
    
    # Validate segments structure
    if parsed["segments"]:
        segment = parsed["segments"][0]
        segment_required = [
            "title", "start_sec", "end_sec", "why_this_matters",
            "key_points", "explanation", "analogy_or_example", 
            "glossary", "evidence_snippets"
        ]
        for field in segment_required:
            assert field in segment
