import json
from typing import List, Dict, Any
from pathlib import Path

from app.models.student_profiles import DetailedStudentProfile, StudentProfileSummary


class ProfileAnalyzer:
    """Service for analyzing student profiles and generating personalization strategies"""
    
    def __init__(self, storage_path: str = "./student_profiles"):
        self.storage_path = Path(storage_path)
        self.storage_path.mkdir(exist_ok=True)
    
    def analyze_profile(self, profile: DetailedStudentProfile) -> StudentProfileSummary:
        """Generate a comprehensive analysis and personalization strategy for a student profile"""
        
        # Analyze academic performance level
        difficulty_level = self._determine_difficulty_level(profile)
        
        # Extract key motivators from goals and interests
        key_motivators = self._extract_motivators(profile)
        
        # Determine learning approach based on challenges and specialties
        learning_approach = self._determine_learning_approach(profile)
        
        # Generate personalization strategy
        personalization_strategy = self._create_personalization_strategy(profile)
        
        # Extract analogy themes from interests
        analogy_themes = self._extract_analogy_themes(profile)
        
        # Generate content adaptations
        content_adaptations = self._generate_content_adaptations(profile)
        
        # Create engagement tactics
        engagement_tactics = self._create_engagement_tactics(profile)
        
        return StudentProfileSummary(
            profile_id=profile.profile_id,
            student_name=profile.name,
            learning_approach=learning_approach,
            personalization_strategy=personalization_strategy,
            key_motivators=key_motivators,
            content_adaptations=content_adaptations,
            analogy_themes=analogy_themes,
            difficulty_level=difficulty_level,
            engagement_tactics=engagement_tactics
        )
    
    def _determine_difficulty_level(self, profile: DetailedStudentProfile) -> str:
        """Determine appropriate difficulty level based on academic performance"""
        grades = profile.academic_performance.grades.lower()
        assessment = profile.academic_performance.assessment_scores.lower()
        
        if "a" in grades and "b" in grades:
            return "advanced"
        elif "below" in assessment or "f" in grades:
            return "novice"
        else:
            return "intermediate"
    
    def _extract_motivators(self, profile: DetailedStudentProfile) -> List[str]:
        """Extract key motivators from goals and interests"""
        motivators = []
        
        # Analyze goals
        for goal in profile.goals:
            if "career" in goal.lower():
                motivators.append("Career-focused learning")
            elif "catch up" in goal.lower() or "improve" in goal.lower():
                motivators.append("Achievement and progress")
            elif "engagement" in goal.lower():
                motivators.append("Interactive and engaging content")
        
        # Analyze interests
        interests = profile.interests.lower()
        if "hands-on" in interests or "creative" in interests:
            motivators.append("Practical, hands-on activities")
        if "video games" in interests:
            motivators.append("Gamified learning experiences")
        if "automotive" in interests or "vocational" in interests:
            motivators.append("Real-world applications")
        
        return motivators or ["Personal growth and understanding"]
    
    def _determine_learning_approach(self, profile: DetailedStudentProfile) -> str:
        """Determine the best learning approach based on profile"""
        specialties = profile.specialties.lower()
        challenges = " ".join(profile.challenges).lower()
        
        if "hands-on" in specialties:
            return "Experiential learning with practical examples and interactive demonstrations"
        elif "traditional lecture" in challenges:
            return "Multi-modal learning with visual aids, interactive elements, and frequent engagement breaks"
        elif "low motivation" in challenges:
            return "Interest-driven learning with immediate relevance and gamified elements"
        else:
            return "Adaptive learning with multiple content formats and personalized pacing"
    
    def _create_personalization_strategy(self, profile: DetailedStudentProfile) -> str:
        """Create a comprehensive personalization strategy"""
        interests_list = [i.strip() for i in profile.interests.split(",")]
        primary_interest = interests_list[0] if interests_list else "practical applications"
        
        strategy = f"Tailor content using {primary_interest} as the primary context for examples and analogies. "
        
        if "hands-on" in profile.specialties.lower():
            strategy += "Emphasize practical applications and step-by-step processes. "
        
        if "below grade level" in profile.academic_performance.assessment_scores.lower():
            strategy += "Provide foundational concepts first, then build complexity gradually. "
        
        if "low motivation" in " ".join(profile.challenges).lower():
            strategy += "Use engaging, bite-sized content with clear progress indicators and immediate relevance."
        
        return strategy
    
    def _extract_analogy_themes(self, profile: DetailedStudentProfile) -> List[str]:
        """Extract themes for analogies from interests"""
        interests = profile.interests.lower()
        themes = []
        
        if "automotive" in interests:
            themes.extend(["car mechanics", "engine systems", "vehicle maintenance"])
        if "video games" in interests:
            themes.extend(["gaming mechanics", "level progression", "strategy games"])
        if "history" in interests:
            themes.extend(["historical events", "cause and effect", "timeline progression"])
        if "creative" in interests:
            themes.extend(["artistic creation", "design process", "creative problem-solving"])
        if "sports" in interests:
            themes.extend(["team strategy", "skill development", "competition"])
        
        return themes or ["everyday life", "practical examples", "real-world scenarios"]
    
    def _generate_content_adaptations(self, profile: DetailedStudentProfile) -> List[str]:
        """Generate specific content adaptations"""
        adaptations = []
        
        # Based on academic performance
        if "below" in profile.academic_performance.assessment_scores.lower():
            adaptations.extend([
                "Break complex concepts into smaller, digestible chunks",
                "Provide additional context and background information",
                "Include more examples and practice opportunities"
            ])
        
        # Based on learning challenges
        challenges = " ".join(profile.challenges).lower()
        if "traditional lecture" in challenges:
            adaptations.extend([
                "Use interactive elements and multimedia content",
                "Incorporate frequent check-ins and engagement points",
                "Provide visual aids and diagrams"
            ])
        
        if "low motivation" in challenges:
            adaptations.extend([
                "Connect content to personal interests and goals",
                "Show immediate practical applications",
                "Use progress tracking and achievement systems"
            ])
        
        # Based on specialties
        if "hands-on" in profile.specialties.lower():
            adaptations.extend([
                "Include step-by-step procedures and processes",
                "Provide practical exercises and applications",
                "Use concrete examples over abstract concepts"
            ])
        
        return adaptations or ["Provide clear, structured content with relevant examples"]
    
    def _create_engagement_tactics(self, profile: DetailedStudentProfile) -> List[str]:
        """Create specific engagement tactics"""
        tactics = []
        
        interests = profile.interests.lower()
        if "video games" in interests:
            tactics.extend([
                "Use game-like progress indicators",
                "Create achievement milestones",
                "Include interactive challenges"
            ])
        
        if "creative" in interests:
            tactics.extend([
                "Encourage creative interpretation of concepts",
                "Provide opportunities for personal expression",
                "Use visual and artistic elements"
            ])
        
        if "hands-on" in profile.specialties.lower():
            tactics.extend([
                "Include practical demonstrations",
                "Provide actionable steps and procedures",
                "Connect theory to real-world applications"
            ])
        
        # Based on challenges
        challenges = " ".join(profile.challenges).lower()
        if "low motivation" in challenges:
            tactics.extend([
                "Start with high-interest topics",
                "Show immediate relevance and benefits",
                "Use shorter, focused learning sessions"
            ])
        
        return tactics or ["Use varied content formats", "Provide clear learning objectives", "Include regular feedback"]
    
    def save_profile(self, profile: DetailedStudentProfile) -> str:
        """Save profile to storage"""
        profile_file = self.storage_path / f"{profile.profile_id}.json"
        
        with open(profile_file, 'w') as f:
            json.dump(profile.dict(), f, indent=2, default=str)
        
        return str(profile_file)
    
    def load_profile(self, profile_id: str) -> DetailedStudentProfile:
        """Load profile from storage"""
        profile_file = self.storage_path / f"{profile_id}.json"
        
        if not profile_file.exists():
            raise FileNotFoundError(f"Profile {profile_id} not found")
        
        with open(profile_file) as f:
            profile_data = json.load(f)
        
        return DetailedStudentProfile(**profile_data)
    
    def list_profiles(self) -> List[str]:
        """List all available profile IDs"""
        return [f.stem for f in self.storage_path.glob("*.json")]
