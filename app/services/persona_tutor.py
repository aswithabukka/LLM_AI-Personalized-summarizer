import json
import os
from typing import List, Dict, Any
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from langchain.schema import HumanMessage, SystemMessage
from langchain.text_splitter import RecursiveCharacterTextSplitter
import chromadb

from app.models.schemas import (
    VideoMetadata, TranscriptSegment, SlideKeyframe, 
    StudentProfile, PersonalizedStudyGuide, ProcessVideoRequest
)
from prompts.system_prompt import SYSTEM_PROMPT, DEVELOPER_PROMPT, create_user_prompt


class PersonaTutorService:
    def __init__(self, openai_api_key: str, chroma_persist_dir: str = "./chroma_db"):
        self.llm = ChatOpenAI(
            model="gpt-4-1106-preview",
            temperature=0.1,
            openai_api_key=openai_api_key
        )
        
        self.embeddings = OpenAIEmbeddings(openai_api_key=openai_api_key)
        
        # Initialize Chroma
        self.chroma_client = chromadb.PersistentClient(path=chroma_persist_dir)
        self.vectorstore = None
        
    def create_retrieval_plan(self, student_profile: StudentProfile, video_metadata=None) -> List[str]:
        """Create universal retrieval queries that work for any video content."""
        queries = []
        
        # UNIVERSAL content queries that work for any video
        queries.extend([
            "main concepts and key ideas",
            "important information and details", 
            "step by step instructions and process",
            "practical examples and demonstrations",
            "fundamental principles and basics",
            "key takeaways and lessons",
            "how to apply these concepts",
            "common mistakes and best practices",
            "getting started and introduction",
            "advanced techniques and methods"
        ])
        
        # Add video title-based queries if available
        if video_metadata and video_metadata.title:
            queries.extend([
                f"content from {video_metadata.title}",
                f"topics covered in {video_metadata.title}",
                f"lessons from {video_metadata.title}"
            ])
        
        # Add student-profile-specific queries for personalization
        for goal in student_profile.goals[:2]:  # Limit to top 2 goals
            queries.append(f"how this relates to {goal}")
            
        for interest in student_profile.interests[:2]:  # Add interests for better analogies
            queries.append(f"examples related to {interest}")
            
        # Add learning style specific queries
        if "example_first" in student_profile.learning_style:
            queries.extend([
                "real world examples and case studies",
                "hands-on practice and exercises"
            ])
        elif "theory_first" in student_profile.learning_style:
            queries.extend([
                "theoretical background and concepts",
                "fundamental understanding and principles"
            ])
            
        return queries[:15]  # Limit to 15 queries for efficiency
    
    def chunk_transcript(self, transcript: List[TranscriptSegment]) -> List[Dict[str, Any]]:
        """Chunk transcript into semantic segments."""
        # Combine transcript segments into larger chunks
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=500,
            chunk_overlap=50,
            separators=["\n\n", "\n", ". ", " "]
        )
        
        chunks = []
        current_text = ""
        current_start = 0
        current_end = 0
        
        for segment in transcript:
            if not current_text:
                current_start = segment.start
                
            current_text += " " + segment.text
            current_end = segment.end
            
            # If chunk is getting large, split it
            if len(current_text) > 400:
                chunks.append({
                    "text": current_text.strip(),
                    "start_sec": current_start,
                    "end_sec": current_end,
                    "metadata": {
                        "start_sec": current_start,
                        "end_sec": current_end,
                        "duration": current_end - current_start
                    }
                })
                current_text = ""
        
        # Add final chunk
        if current_text:
            chunks.append({
                "text": current_text.strip(),
                "start_sec": current_start,
                "end_sec": current_end,
                "metadata": {
                    "start_sec": current_start,
                    "end_sec": current_end,
                    "duration": current_end - current_start
                }
            })
        
        return chunks
    
    def setup_vector_store(self, video_id: str, chunks: List[Dict[str, Any]]):
        """Set up vector store with transcript chunks - always fresh for each request."""
        collection_name = f"video_{video_id}_{hash(str(chunks))}"  # Include content hash for uniqueness
        
        try:
            # Always delete existing collection to ensure fresh content
            self.chroma_client.delete_collection(collection_name)
        except:
            pass
        
        print(f"🔄 Creating fresh vector store for video {video_id} with {len(chunks)} chunks")
        # Create new collection
        collection = self.chroma_client.create_collection(collection_name)
        
        # Prepare documents for embedding
        texts = [chunk["text"] for chunk in chunks]
        metadatas = [chunk["metadata"] for chunk in chunks]
        ids = [f"chunk_{i}" for i in range(len(chunks))]
        
        # Create embeddings and add to collection
        embeddings = self.embeddings.embed_documents(texts)
        
        collection.add(
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas,
            ids=ids
        )
        
        self.current_collection = collection
        
    def retrieve_relevant_segments(self, queries: List[str], top_k: int = 20) -> List[Dict[str, Any]]:
        """Retrieve relevant transcript segments based on queries."""
        all_results = []
        
        for query in queries:
            # Get embedding for query
            query_embedding = self.embeddings.embed_query(query)
            
            # Search in collection
            results = self.current_collection.query(
                query_embeddings=[query_embedding],
                n_results=min(5, top_k // len(queries))
            )
            
            # Process results
            for i, doc in enumerate(results['documents'][0]):
                metadata = results['metadatas'][0][i]
                all_results.append({
                    "text": doc,
                    "start_sec": metadata["start_sec"],
                    "end_sec": metadata["end_sec"],
                    "query": query,
                    "score": 1.0 - results['distances'][0][i] if 'distances' in results else 1.0
                })
        
        # Remove duplicates and sort by score
        seen_segments = set()
        unique_results = []
        
        for result in sorted(all_results, key=lambda x: x['score'], reverse=True):
            segment_key = (result['start_sec'], result['end_sec'])
            if segment_key not in seen_segments:
                seen_segments.add(segment_key)
                unique_results.append(result)
        
        return unique_results[:top_k]
    
    def generate_study_guide(self, request: ProcessVideoRequest) -> PersonalizedStudyGuide:
        """Generate personalized study guide using LLM orchestrator."""
        
        # Step 1: Chunk transcript
        chunks = self.chunk_transcript(request.transcript)
        
        # Step 2: Set up vector store
        self.setup_vector_store(request.video_metadata.id, chunks)
        
        # Step 3: Create retrieval plan
        queries = self.create_retrieval_plan(request.student_profile, request.video_metadata)
        print(f"🔍 Generated {len(queries)} retrieval queries:")
        for i, query in enumerate(queries[:5]):  # Show first 5 queries
            print(f"  Query {i+1}: {query}")
        
        # Step 4: Retrieve relevant segments
        relevant_segments = self.retrieve_relevant_segments(queries)
        
        # Step 5: Prepare context for LLM
        context_transcript = []
        print(f"🔍 Retrieved {len(relevant_segments)} relevant segments, using top 20")
        for i, segment in enumerate(relevant_segments[:20]):  # Increased from 10 to 20
            context_transcript.append({
                "start": segment["start_sec"],
                "end": segment["end_sec"],
                "text": segment["text"]
            })
            if i < 3:  # Log first 3 segments for debugging
                print(f"  Segment {i+1}: {segment['text'][:100]}...")
        
        # Step 6: Generate study guide using LLM
        user_prompt = create_user_prompt(
            video_metadata=request.video_metadata.dict(),
            student_profile=request.student_profile.dict(),
            task=request.task,
            transcript=context_transcript,
            slides_or_keyframes=[kf.dict() for kf in request.slides_or_keyframes] if request.slides_or_keyframes else None
        )
        
        messages = [
            SystemMessage(content=SYSTEM_PROMPT),
            HumanMessage(content=user_prompt)
        ]
        
        response = self.llm.invoke(messages)
        
        # Step 7: Parse and validate JSON response
        try:
            response_content = response.content.strip()
            
            # Try to extract JSON if there's extra text
            if response_content.startswith('```json'):
                # Extract JSON from markdown code block
                start = response_content.find('{')
                end = response_content.rfind('}') + 1
                if start != -1 and end != 0:
                    response_content = response_content[start:end]
            elif not response_content.startswith('{'):
                # Try to find JSON in the response
                start = response_content.find('{')
                end = response_content.rfind('}') + 1
                if start != -1 and end != 0:
                    response_content = response_content[start:end]
            
            study_guide_data = json.loads(response_content)
            study_guide = PersonalizedStudyGuide(**study_guide_data)
            return study_guide
        except json.JSONDecodeError as e:
            print(f"❌ LLM Response: {response.content[:500]}...")
            raise ValueError(f"Invalid JSON response from LLM: {e}")
        except Exception as e:
            print(f"❌ LLM Response: {response.content[:500]}...")
            raise ValueError(f"Failed to create study guide: {e}")
    
    def validate_study_guide(self, study_guide: PersonalizedStudyGuide, 
                           transcript: List[TranscriptSegment]) -> bool:
        """Validate study guide against quality checks."""
        
        # Check timestamp validity
        max_duration = max(seg.end for seg in transcript)
        
        for segment in study_guide.segments:
            if segment.start_sec < 0 or segment.end_sec > max_duration:
                return False
            if segment.start_sec >= segment.end_sec:
                return False
                
        # Check evidence snippets
        for segment in study_guide.segments:
            for evidence in segment.evidence_snippets:
                if evidence.ts_start < 0 or evidence.ts_end > max_duration:
                    return False
                    
        return True
    
    def estimate_reading_time(self, study_guide: PersonalizedStudyGuide) -> int:
        """Estimate reading time in minutes."""
        total_words = 0
        
        # Count words in overview
        for point in study_guide.high_level_overview:
            total_words += len(point.split())
            
        # Count words in segments
        for segment in study_guide.segments:
            total_words += len(segment.explanation.split())
            total_words += len(segment.analogy_or_example.split())
            for point in segment.key_points:
                total_words += len(point.split())
                
        # Average reading speed: 200 words per minute
        return max(1, total_words // 200)
    
    def cleanup_collection(self, video_id: str):
        """Clean up vector store collection."""
        collection_name = f"video_{video_id}"
        try:
            self.chroma_client.delete_collection(collection_name)
        except:
            pass
