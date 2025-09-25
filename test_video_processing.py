#!/usr/bin/env python3
"""
Test script to debug video processing issues
"""

import sys
import os
sys.path.append('.')

from app.services.video_processor import VideoProcessor
import tempfile

def test_video_processor():
    print("🧪 Testing VideoProcessor...")
    
    # Create a temporary directory for testing
    with tempfile.TemporaryDirectory() as temp_dir:
        print(f"Using temp directory: {temp_dir}")
        
        try:
            # Initialize processor
            processor = VideoProcessor(temp_dir)
            print("✅ VideoProcessor initialized")
            
            # Test video download
            url = "https://www.youtube.com/watch?v=Aim3e8JZWqs"
            print(f"🔄 Testing video download from: {url}")
            
            video_id, metadata = processor.download_video(url)
            print(f"✅ Video downloaded successfully!")
            print(f"   Video ID: {video_id}")
            print(f"   Title: {metadata.title}")
            print(f"   Duration: {metadata.duration_seconds} seconds")
            
            # Test audio extraction
            print("🔄 Testing audio extraction...")
            audio_path = processor.extract_audio(video_id)
            print(f"✅ Audio extracted to: {audio_path}")
            
            # Test transcription (just a small portion)
            print("🔄 Testing transcription...")
            transcript = processor.transcribe_audio(audio_path)
            print(f"✅ Transcription completed! Found {len(transcript)} segments")
            
            if transcript:
                print(f"   First segment: {transcript[0].text[:100]}...")
            
            print("🎉 All tests passed!")
            
        except Exception as e:
            print(f"❌ Test failed: {e}")
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    test_video_processor()
