# PersonaTutor Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Prerequisites

Make sure you have these installed:
- **Python 3.8+** 
- **Node.js 16+** and npm
- **FFmpeg** (for video processing)
- **Tesseract OCR** (for slide text extraction)

**macOS Installation:**
```bash
brew install python node ffmpeg tesseract
```

**Ubuntu Installation:**
```bash
sudo apt-get install python3 nodejs npm ffmpeg tesseract-ocr
```

### 1. Automated Setup

Run the setup script to configure everything automatically:

```bash
cd PersonaTutor
python3 setup.py
```

This will:
- ✅ Check system dependencies
- ✅ Create Python virtual environment
- ✅ Install all Python packages
- ✅ Install frontend dependencies
- ✅ Create necessary directories
- ✅ Set up configuration files

### 2. Configure API Keys

Edit the `.env` file with your API keys:

```bash
# Required
OPENAI_API_KEY=your_openai_api_key_here

# Optional (for better reranking)
COHERE_API_KEY=your_cohere_api_key_here
```

### 3. Start the Application

**Terminal 1 - Backend:**
```bash
source venv/bin/activate  # On Windows: venv\Scripts\activate
uvicorn app.main:app --reload
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 4. Open the App

Visit **http://localhost:3000** in your browser!

## 🎯 How to Use PersonaTutor

### Step 1: Set Up Your Profile
1. Click "Student Profile" in the navigation
2. Fill in your learning preferences:
   - **Name & Age Band**
   - **Learning Goals** (what you want to achieve)
   - **Interests** (for personalized analogies)
   - **Background Knowledge** (novice/intermediate/advanced)
   - **Learning Style** (visual, verbal, hands-on, example-first)
   - **Strengths & Weaknesses**

### Step 2: Upload a Video
1. Click "Upload Video"
2. Choose either:
   - **YouTube URL** (paste any YouTube video link)
   - **Upload File** (MP4, AVI, MOV, etc.)
3. Wait for processing (transcription + analysis)

### Step 3: Get Your Personalized Study Guide
- AI analyzes the video content
- Creates timestamped segments tailored to your profile
- Generates analogies based on your interests
- Provides practice questions and study plan
- Includes interactive video player with chapter markers

## 🛠 Development Commands

### Backend Development
```bash
# Run with auto-reload
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Run tests
pytest tests/ -v

# Check code style
black app/ tests/
flake8 app/ tests/
```

### Frontend Development
```bash
cd frontend

# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Docker Development
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📁 Project Structure

```
PersonaTutor/
├── app/                    # FastAPI backend
│   ├── main.py            # API entry point
│   ├── models/            # Pydantic schemas
│   ├── services/          # Business logic
│   │   ├── video_processor.py    # Video processing pipeline
│   │   └── persona_tutor.py      # AI study guide generation
│   └── core/              # Configuration
├── frontend/              # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   └── services/      # API client
├── prompts/               # LLM prompt templates
├── tests/                 # Test suite
├── videos/                # Uploaded videos (created automatically)
├── chroma_db/            # Vector database (created automatically)
└── requirements.txt       # Python dependencies
```

## 🔧 Troubleshooting

### Common Issues

**"Module not found" errors:**
```bash
# Make sure virtual environment is activated
source venv/bin/activate
pip install -r requirements.txt
```

**FFmpeg not found:**
```bash
# macOS
brew install ffmpeg

# Ubuntu
sudo apt-get install ffmpeg
```

**Video processing fails:**
- Check that the video URL is accessible
- Ensure sufficient disk space
- Verify FFmpeg installation

**Frontend won't start:**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Performance Tips

1. **Use smaller videos** for testing (< 30 minutes)
2. **Set constraints** in your profile (e.g., "<10 min summary")
3. **Use local models** for better privacy:
   - Replace OpenAI with local Llama models
   - Use local embedding models (bge-large)

### API Endpoints

- `POST /api/videos/upload-url` - Process YouTube video
- `POST /api/videos/upload-file` - Upload video file
- `GET /api/videos/{id}/status` - Check processing status
- `POST /api/videos/{id}/study-guide` - Generate study guide
- `GET /api/videos/{id}/transcript` - Get transcript
- `GET /api/videos/{id}/keyframes` - Get slide keyframes

## 🎓 Example Use Cases

### 1. Student Learning
- Upload lecture recordings
- Get personalized summaries
- Practice with custom quizzes
- Focus on weak areas

### 2. Professional Development
- Process conference talks
- Extract key insights
- Get action items
- Create study materials

### 3. Research & Analysis
- Analyze educational content
- Compare teaching methods
- Extract structured data
- Generate reports

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is open source. See LICENSE file for details.

---

**Need help?** Check the full README.md or create an issue on GitHub!
