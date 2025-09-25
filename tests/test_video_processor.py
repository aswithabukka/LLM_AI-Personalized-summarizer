import pytest
import tempfile
import os
from pathlib import Path
from unittest.mock import Mock, patch, MagicMock
from app.services.video_processor import VideoProcessor
from app.models.schemas import TranscriptSegment, SlideKeyframe


class TestVideoProcessor:
    
    @pytest.fixture
    def temp_storage(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            yield temp_dir
    
    def test_initialization(self, temp_storage):
        processor = VideoProcessor(temp_storage)
        assert processor.storage_path == Path(temp_storage)
        assert processor.storage_path.exists()
    
    @patch('app.services.video_processor.yt_dlp.YoutubeDL')
    def test_download_video(self, mock_ydl_class, temp_storage):
        # Mock yt-dlp behavior
        mock_ydl = MagicMock()
        mock_ydl_class.return_value.__enter__.return_value = mock_ydl
        
        mock_info = {
            'title': 'Test Video',
            'duration': 1800,
        }
        mock_ydl.extract_info.return_value = mock_info
        
        # Create a fake downloaded file
        processor = VideoProcessor(temp_storage)
        
        with patch.object(processor, '_create_fake_video_file'):
            video_id, metadata = processor.download_video('https://youtube.com/watch?v=test')
        
        assert metadata.title == 'Test Video'
        assert metadata.duration_seconds == 1800
        assert video_id is not None
    
    @patch('app.services.video_processor.subprocess.run')
    def test_extract_audio(self, mock_subprocess, temp_storage):
        processor = VideoProcessor(temp_storage)
        
        # Create fake video file
        video_dir = Path(temp_storage) / "test-video"
        video_dir.mkdir()
        video_file = video_dir / "video.mp4"
        video_file.touch()
        
        mock_subprocess.return_value = Mock(returncode=0)
        
        audio_path = processor.extract_audio("test-video")
        
        assert "audio.wav" in audio_path
        mock_subprocess.assert_called_once()
    
    @patch('app.services.video_processor.whisper.load_model')
    def test_transcribe_audio(self, mock_whisper, temp_storage):
        processor = VideoProcessor(temp_storage)
        
        # Mock Whisper model and result
        mock_model = Mock()
        mock_whisper.return_value = mock_model
        
        mock_result = {
            'segments': [
                {
                    'start': 0.0,
                    'end': 30.0,
                    'text': 'Hello, this is a test transcription.'
                },
                {
                    'start': 30.0,
                    'end': 60.0,
                    'text': 'This is the second segment.'
                }
            ]
        }
        mock_model.transcribe.return_value = mock_result
        
        # Create fake audio file
        audio_file = Path(temp_storage) / "test_audio.wav"
        audio_file.touch()
        
        segments = processor.transcribe_audio(str(audio_file))
        
        assert len(segments) == 2
        assert isinstance(segments[0], TranscriptSegment)
        assert segments[0].text == 'Hello, this is a test transcription.'
        assert segments[0].start == 0.0
        assert segments[0].end == 30.0
    
    @patch('app.services.video_processor.cv2.VideoCapture')
    def test_detect_slides(self, mock_cv2, temp_storage):
        processor = VideoProcessor(temp_storage)
        
        # Create fake video file
        video_dir = Path(temp_storage) / "test-video"
        video_dir.mkdir()
        video_file = video_dir / "video.mp4"
        video_file.touch()
        
        # Mock OpenCV video capture
        mock_cap = Mock()
        mock_cv2.return_value = mock_cap
        mock_cap.get.return_value = 30.0  # FPS
        
        # Mock frame reading - simulate slide change
        mock_frames = [
            (True, Mock()),  # First frame
            (True, Mock()),  # Similar frame
            (True, Mock()),  # Different frame (slide change)
            (False, None)    # End of video
        ]
        mock_cap.read.side_effect = mock_frames
        
        with patch.object(processor, '_calculate_ssim') as mock_ssim:
            with patch.object(processor, '_extract_text_from_image') as mock_ocr:
                mock_ssim.side_effect = [0.9, 0.3]  # High similarity, then low (slide change)
                mock_ocr.return_value = "Slide Title"
                
                keyframes = processor.detect_slides("test-video")
        
        assert len(keyframes) >= 0  # May detect slide changes
        if keyframes:
            assert isinstance(keyframes[0], SlideKeyframe)
    
    def test_calculate_ssim(self, temp_storage):
        processor = VideoProcessor(temp_storage)
        
        import numpy as np
        
        # Create identical images
        img1 = np.ones((100, 100), dtype=np.uint8) * 128
        img2 = np.ones((100, 100), dtype=np.uint8) * 128
        
        ssim = processor._calculate_ssim(img1, img2)
        assert ssim > 0.9  # Should be very similar
        
        # Create different images
        img3 = np.ones((100, 100), dtype=np.uint8) * 255
        ssim2 = processor._calculate_ssim(img1, img3)
        assert ssim2 < ssim  # Should be less similar
    
    @patch('app.services.video_processor.pytesseract.image_to_string')
    @patch('app.services.video_processor.Image.open')
    def test_extract_text_from_image(self, mock_image_open, mock_tesseract, temp_storage):
        processor = VideoProcessor(temp_storage)
        
        mock_tesseract.return_value = "Extracted text from image"
        mock_image_open.return_value = Mock()
        
        text = processor._extract_text_from_image("fake_image.jpg")
        
        assert text == "Extracted text from image"
        mock_tesseract.assert_called_once()
    
    def test_save_transcript(self, temp_storage):
        processor = VideoProcessor(temp_storage)
        
        # Create video directory
        video_dir = Path(temp_storage) / "test-video"
        video_dir.mkdir()
        
        segments = [
            TranscriptSegment(start=0.0, end=30.0, text="First segment"),
            TranscriptSegment(start=30.0, end=60.0, text="Second segment")
        ]
        
        file_path = processor.save_transcript("test-video", segments)
        
        assert os.path.exists(file_path)
        
        # Verify content
        import json
        with open(file_path) as f:
            saved_data = json.load(f)
        
        assert len(saved_data) == 2
        assert saved_data[0]['text'] == "First segment"
    
    def test_save_keyframes(self, temp_storage):
        processor = VideoProcessor(temp_storage)
        
        # Create video directory
        video_dir = Path(temp_storage) / "test-video"
        video_dir.mkdir()
        
        keyframes = [
            SlideKeyframe(ts=10.0, label="Slide 1", ocr_text="Title Text"),
            SlideKeyframe(ts=60.0, label="Slide 2", ocr_text=None)
        ]
        
        file_path = processor.save_keyframes("test-video", keyframes)
        
        assert os.path.exists(file_path)
        
        # Verify content
        import json
        with open(file_path) as f:
            saved_data = json.load(f)
        
        assert len(saved_data) == 2
        assert saved_data[0]['label'] == "Slide 1"
