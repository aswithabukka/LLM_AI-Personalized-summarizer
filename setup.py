#!/usr/bin/env python3
"""
PersonaTutor Setup Script

This script helps set up the PersonaTutor development environment.
"""

import os
import sys
import subprocess
import shutil
from pathlib import Path


def run_command(cmd, cwd=None, check=True):
    """Run a shell command and return the result."""
    print(f"Running: {cmd}")
    try:
        result = subprocess.run(
            cmd, shell=True, cwd=cwd, check=check,
            capture_output=True, text=True
        )
        if result.stdout:
            print(result.stdout)
        return result
    except subprocess.CalledProcessError as e:
        print(f"Error running command: {e}")
        if e.stderr:
            print(f"Error output: {e.stderr}")
        if check:
            sys.exit(1)
        return e


def check_dependencies():
    """Check if required system dependencies are installed."""
    print("Checking system dependencies...")
    
    dependencies = {
        'python3': 'Python 3.8+',
        'node': 'Node.js 16+',
        'npm': 'npm',
        'ffmpeg': 'FFmpeg',
        'tesseract': 'Tesseract OCR'
    }
    
    missing = []
    for cmd, name in dependencies.items():
        result = run_command(f"which {cmd}", check=False)
        if result.returncode != 0:
            missing.append(name)
    
    if missing:
        print(f"Missing dependencies: {', '.join(missing)}")
        print("\nPlease install the missing dependencies:")
        print("macOS: brew install python node ffmpeg tesseract")
        print("Ubuntu: sudo apt-get install python3 nodejs npm ffmpeg tesseract-ocr")
        return False
    
    print("✓ All system dependencies found")
    return True


def setup_python_environment():
    """Set up Python virtual environment and install dependencies."""
    print("\nSetting up Python environment...")
    
    # Create virtual environment if it doesn't exist
    if not Path("venv").exists():
        run_command("python3 -m venv venv")
    
    # Install Python dependencies
    pip_cmd = "./venv/bin/pip" if os.name != 'nt' else ".\\venv\\Scripts\\pip"
    run_command(f"{pip_cmd} install --upgrade pip")
    run_command(f"{pip_cmd} install -r requirements.txt")
    
    print("✓ Python environment set up")


def setup_frontend():
    """Set up the React frontend."""
    print("\nSetting up frontend...")
    
    frontend_dir = Path("frontend")
    if not frontend_dir.exists():
        print("Frontend directory not found!")
        return False
    
    # Install npm dependencies
    run_command("npm install", cwd=frontend_dir)
    
    print("✓ Frontend dependencies installed")
    return True


def create_directories():
    """Create necessary directories."""
    print("\nCreating directories...")
    
    directories = [
        "videos",
        "audio", 
        "transcripts",
        "chroma_db",
        "logs"
    ]
    
    for dir_name in directories:
        Path(dir_name).mkdir(exist_ok=True)
        print(f"✓ Created {dir_name}/")


def setup_environment_file():
    """Set up environment configuration."""
    print("\nSetting up environment configuration...")
    
    env_example = Path(".env.example")
    env_file = Path(".env")
    
    if not env_file.exists() and env_example.exists():
        shutil.copy(env_example, env_file)
        print("✓ Created .env file from .env.example")
        print("⚠️  Please edit .env file with your API keys")
    else:
        print("✓ .env file already exists")


def run_tests():
    """Run the test suite."""
    print("\nRunning tests...")
    
    python_cmd = "./venv/bin/python" if os.name != 'nt' else ".\\venv\\Scripts\\python"
    result = run_command(f"{python_cmd} -m pytest tests/ -v", check=False)
    
    if result.returncode == 0:
        print("✓ All tests passed")
    else:
        print("⚠️  Some tests failed - this is normal for initial setup")


def main():
    """Main setup function."""
    print("PersonaTutor Setup Script")
    print("=" * 40)
    
    # Check if we're in the right directory
    if not Path("requirements.txt").exists():
        print("Error: Please run this script from the PersonaTutor root directory")
        sys.exit(1)
    
    # Run setup steps
    steps = [
        ("Checking dependencies", check_dependencies),
        ("Setting up Python environment", setup_python_environment),
        ("Setting up frontend", setup_frontend),
        ("Creating directories", create_directories),
        ("Setting up environment", setup_environment_file),
        ("Running tests", run_tests)
    ]
    
    for step_name, step_func in steps:
        try:
            if not step_func():
                print(f"⚠️  {step_name} completed with warnings")
        except Exception as e:
            print(f"❌ {step_name} failed: {e}")
            sys.exit(1)
    
    print("\n" + "=" * 40)
    print("✅ Setup completed successfully!")
    print("\nNext steps:")
    print("1. Edit .env file with your OpenAI API key")
    print("2. Start the backend: uvicorn app.main:app --reload")
    print("3. Start the frontend: cd frontend && npm run dev")
    print("4. Open http://localhost:3000 in your browser")


if __name__ == "__main__":
    main()
