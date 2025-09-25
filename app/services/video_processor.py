import os
import uuid
import subprocess
import tempfile
import ssl
from pathlib import Path
from typing import List, Optional, Tuple
import yt_dlp
import whisper
import cv2
import numpy as np
from PIL import Image
import pytesseract

from app.models.schemas import VideoMetadata, TranscriptSegment, SlideKeyframe


class VideoProcessor:
    def __init__(self, storage_path: str = "./videos"):
        self.storage_path = Path(storage_path)
        self.storage_path.mkdir(exist_ok=True)
        
        # Initialize Whisper model
        self.whisper_model = whisper.load_model("base")  # Use "large-v3" for production
        
    def download_video(self, url: str, video_id: str = None) -> Tuple[str, VideoMetadata]:
        """Download video from URL and return video_id and metadata."""
        if video_id is None:
            video_id = str(uuid.uuid4())
        output_path = self.storage_path / video_id
        output_path.mkdir(exist_ok=True)
        
        ydl_opts = {
            'outtmpl': str(output_path / '%(title)s.%(ext)s'),
            'format': 'best[height<=720]',  # Limit quality for processing speed
            'nocheckcertificate': True,  # Skip SSL certificate verification
        }
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            # Extract info without downloading first
            info = ydl.extract_info(url, download=False)
            
            # Create metadata
            metadata = VideoMetadata(
                id=video_id,
                title=info.get('title', 'Unknown Title'),
                duration_seconds=int(info.get('duration', 0)),
                url=url
            )
            
            # Download the video
            ydl.download([url])
            
            # Find the downloaded file
            video_files = list(output_path.glob('*'))
            if not video_files:
                raise Exception("Failed to download video")
                
            video_file = video_files[0]
            
            # Rename to standard format
            final_path = output_path / f"video.{video_file.suffix.lstrip('.')}"
            video_file.rename(final_path)
            
        return video_id, metadata
    
    def extract_audio(self, video_id: str) -> str:
        """Extract audio from video using ffmpeg."""
        video_path = self.storage_path / video_id
        video_file = next(video_path.glob("video.*"))
        audio_file = video_path / "audio.wav"
        
        cmd = [
            'ffmpeg', '-i', str(video_file),
            '-vn', '-acodec', 'pcm_s16le', '-ar', '16000', '-ac', '1',
            str(audio_file), '-y'
        ]
        
        subprocess.run(cmd, check=True, capture_output=True)
        return str(audio_file)
    
    def transcribe_audio(self, audio_path: str) -> List[TranscriptSegment]:
        """Transcribe audio using Whisper and return timestamped segments."""
        result = self.whisper_model.transcribe(
            audio_path,
            word_timestamps=True,
            verbose=False
        )
        
        segments = []
        for segment in result['segments']:
            segments.append(TranscriptSegment(
                start=segment['start'],
                end=segment['end'],
                text=segment['text'].strip(),
                speaker=None  # Add speaker diarization later if needed
            ))
        
        return segments
    
    def detect_slides(self, video_id: str, threshold: float = 0.8) -> List[SlideKeyframe]:
        """Detect slide changes using SSIM and extract keyframes."""
        video_path = self.storage_path / video_id
        video_file = next(video_path.glob("video.*"))
        
        cap = cv2.VideoCapture(str(video_file))
        fps = cap.get(cv2.CAP_PROP_FPS)
        
        keyframes = []
        prev_frame = None
        frame_count = 0
        
        # Sample every 30 frames (1 second at 30fps)
        sample_rate = max(1, int(fps))
        
        while True:
            ret, frame = cap.read()
            if not ret:
                break
                
            if frame_count % sample_rate == 0:
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                
                if prev_frame is not None:
                    # Calculate SSIM between consecutive frames
                    ssim = self._calculate_ssim(prev_frame, gray)
                    
                    # If SSIM drops below threshold, it's likely a slide change
                    if ssim < threshold:
                        timestamp = frame_count / fps
                        
                        # Save keyframe
                        keyframe_path = video_path / f"keyframe_{len(keyframes)}.jpg"
                        cv2.imwrite(str(keyframe_path), frame)
                        
                        # Extract text using OCR
                        ocr_text = self._extract_text_from_image(str(keyframe_path))
                        
                        keyframes.append(SlideKeyframe(
                            ts=timestamp,
                            label=f"Slide {len(keyframes) + 1}",
                            ocr_text=ocr_text if ocr_text.strip() else None
                        ))
                
                prev_frame = gray
            
            frame_count += 1
        
        cap.release()
        return keyframes
    
    def _calculate_ssim(self, img1: np.ndarray, img2: np.ndarray) -> float:
        """Calculate Structural Similarity Index between two images."""
        # Simple SSIM implementation
        mu1 = cv2.GaussianBlur(img1, (11, 11), 1.5)
        mu2 = cv2.GaussianBlur(img2, (11, 11), 1.5)
        
        mu1_sq = mu1 * mu1
        mu2_sq = mu2 * mu2
        mu1_mu2 = mu1 * mu2
        
        sigma1_sq = cv2.GaussianBlur(img1 * img1, (11, 11), 1.5) - mu1_sq
        sigma2_sq = cv2.GaussianBlur(img2 * img2, (11, 11), 1.5) - mu2_sq
        sigma12 = cv2.GaussianBlur(img1 * img2, (11, 11), 1.5) - mu1_mu2
        
        c1 = (0.01 * 255) ** 2
        c2 = (0.03 * 255) ** 2
        
        ssim_map = ((2 * mu1_mu2 + c1) * (2 * sigma12 + c2)) / ((mu1_sq + mu2_sq + c1) * (sigma1_sq + sigma2_sq + c2))
        
        return float(np.mean(ssim_map))
    
    def _extract_text_from_image(self, image_path: str) -> str:
        """Extract text from image using OCR."""
        try:
            image = Image.open(image_path)
            text = pytesseract.image_to_string(image)
            return text
        except Exception:
            return ""
    
    def process_video_complete(self, video_id: str) -> Tuple[List[TranscriptSegment], List[SlideKeyframe]]:
        """Complete video processing pipeline."""
        # Extract audio
        audio_path = self.extract_audio(video_id)
        
        # Transcribe
        transcript = self.transcribe_audio(audio_path)
        
        # Detect slides
        keyframes = self.detect_slides(video_id)
        
        return transcript, keyframes
    
    def save_transcript(self, video_id: str, transcript: List[TranscriptSegment]) -> str:
        """Save transcript to file."""
        video_path = self.storage_path / video_id
        transcript_file = video_path / "transcript.json"
        
        import json
        with open(transcript_file, 'w') as f:
            json.dump([segment.dict() for segment in transcript], f, indent=2)
        
        return str(transcript_file)
    
    def save_keyframes(self, video_id: str, keyframes: List[SlideKeyframe]) -> str:
        """Save keyframes metadata to file."""
        video_path = self.storage_path / video_id
        keyframes_file = video_path / "keyframes.json"
        
        import json
        with open(keyframes_file, 'w') as f:
            json.dump([kf.dict() for kf in keyframes], f, indent=2)
        
        return str(keyframes_file)
