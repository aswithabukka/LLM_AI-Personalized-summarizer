import React from 'react'
import { Link } from 'react-router-dom'
import { Play, Brain, Target, Clock, Upload, User, BookOpen, Users } from 'lucide-react'

export function HomePage() {
  return (
    <div className="px-4 py-8">
      {/* Hero Section */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          AI-Powered Personalized Study Guides
        </h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
          Transform any video lecture into a personalized study guide tailored to your learning style, 
          interests, and knowledge level. Get timestamped summaries, custom analogies, and practice questions.
        </p>
        <div className="flex justify-center space-x-4">
          <Link
            to="/upload"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center"
          >
            <Upload className="h-5 w-5 mr-2" />
            Upload Video
          </Link>
          <Link
            to="/profile"
            className="bg-gray-100 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors flex items-center"
          >
            <User className="h-5 w-5 mr-2" />
            Set Up Profile
          </Link>
        </div>
      </div>

      {/* Features */}
      <div className="grid md:grid-cols-3 gap-8 mb-12">
        <div className="text-center p-6 bg-white rounded-lg shadow-sm">
          <Brain className="h-12 w-12 text-blue-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">AI-Powered Analysis</h3>
          <p className="text-gray-600">
            Advanced AI analyzes video content and creates personalized explanations 
            based on your learning preferences and background knowledge.
          </p>
        </div>
        <div className="text-center p-6 bg-white rounded-lg shadow-sm">
          <Target className="h-12 w-12 text-green-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Tailored Content</h3>
          <p className="text-gray-600">
            Get analogies that match your interests, explanations at your level, 
            and focus on topics aligned with your learning goals.
          </p>
        </div>
        <div className="text-center p-6 bg-white rounded-lg shadow-sm">
          <Play className="h-12 w-12 text-purple-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Interactive Timeline</h3>
          <p className="text-gray-600">
            Navigate through video content with timestamped chapters, 
            key concepts, and practice questions linked to specific moments.
          </p>
        </div>
      </div>

      {/* How it Works */}
      <div className="bg-white rounded-lg p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-center mb-8">How PersonaTutor Works</h2>
        <div className="grid md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
              <span className="text-blue-600 font-bold">1</span>
            </div>
            <h3 className="font-semibold mb-2">Upload Video</h3>
            <p className="text-sm text-gray-600">
              Upload a video file or provide a YouTube URL
            </p>
          </div>
          <div className="text-center">
            <div className="bg-green-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
              <span className="text-green-600 font-bold">2</span>
            </div>
            <h3 className="font-semibold mb-2">AI Processing</h3>
            <p className="text-sm text-gray-600">
              AI transcribes, analyzes, and segments the content
            </p>
          </div>
          <div className="text-center">
            <div className="bg-purple-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
              <span className="text-purple-600 font-bold">3</span>
            </div>
            <h3 className="font-semibold mb-2">Personalization</h3>
            <p className="text-sm text-gray-600">
              Content is tailored to your profile and learning style
            </p>
          </div>
          <div className="text-center">
            <div className="bg-orange-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
              <span className="text-orange-600 font-bold">4</span>
            </div>
            <h3 className="font-semibold mb-2">Study Guide</h3>
            <p className="text-sm text-gray-600">
              Get your personalized study guide with practice questions
            </p>
          </div>
        </div>
      </div>

      {/* Saved Profiles Feature Highlight */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-8 mb-12">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Pre-loaded Student Profiles
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Choose from detailed student profiles with comprehensive learning preferences, 
              challenges, and interests for instant personalization.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg p-4 border border-blue-200">
              <h3 className="font-semibold text-gray-900">Tyler Johnson</h3>
              <p className="text-sm text-gray-600">8th Grade • Hands-on Learning</p>
              <p className="text-xs text-gray-500 mt-1">Automotive interests, gaming</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-blue-200">
              <h3 className="font-semibold text-gray-900">Sarah Chen</h3>
              <p className="text-sm text-gray-600">11th Grade • STEM Focus</p>
              <p className="text-xs text-gray-500 mt-1">Robotics, environmental science</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-blue-200">
              <h3 className="font-semibold text-gray-900">Marcus Williams</h3>
              <p className="text-sm text-gray-600">College • Business</p>
              <p className="text-xs text-gray-500 mt-1">Music production, entrepreneurship</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-blue-200">
              <h3 className="font-semibold text-gray-900">Emma Rodriguez</h3>
              <p className="text-sm text-gray-600">5th Grade • Creative Arts</p>
              <p className="text-xs text-gray-500 mt-1">Drawing, storytelling, animals</p>
            </div>
          </div>

          <div className="text-center">
            <Link
              to="/saved-profiles"
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mr-4"
            >
              <BookOpen className="h-5 w-5 mr-2" />
              View All Profiles
            </Link>
            <Link
              to="/upload"
              className="inline-flex items-center px-6 py-3 bg-white text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
            >
              <Upload className="h-5 w-5 mr-2" />
              Start with Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
