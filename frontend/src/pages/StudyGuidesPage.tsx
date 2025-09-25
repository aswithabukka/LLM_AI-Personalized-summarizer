import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Play, Clock, User, Calendar, Eye, Trash2, AlertCircle, Loader2 } from 'lucide-react'

interface StudyGuideItem {
  video_id: string
  title: string
  student_name: string
  profile_id?: string
  duration_seconds: number
  reading_time_minutes: number
  created_at: string
  segments_count: number
  quiz_count: number
}

export function StudyGuidesPage() {
  const [studyGuides, setStudyGuides] = useState<StudyGuideItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadStudyGuides()
  }, [])

  const loadStudyGuides = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // This would be replaced with an actual API endpoint
      // For now, we'll check localStorage for any study guides
      const guides = getStoredStudyGuides()
      setStudyGuides(guides)
      
    } catch (err) {
      setError('Failed to load study guides')
      console.error('Error loading study guides:', err)
    } finally {
      setLoading(false)
    }
  }

  const getStoredStudyGuides = (): StudyGuideItem[] => {
    // Check localStorage for study guide history
    const stored = localStorage.getItem('study_guides_history')
    if (stored) {
      try {
        return JSON.parse(stored)
      } catch {
        return []
      }
    }
    return []
  }

  const deleteStudyGuide = async (videoId: string) => {
    if (!confirm('Are you sure you want to delete this study guide?')) {
      return
    }

    try {
      // Remove from localStorage
      const updated = studyGuides.filter(guide => guide.video_id !== videoId)
      localStorage.setItem('study_guides_history', JSON.stringify(updated))
      setStudyGuides(updated)
    } catch (err) {
      setError('Failed to delete study guide')
    }
  }

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch {
      return 'Unknown date'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
          <p className="text-gray-600">Loading study guides...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <BookOpen className="h-8 w-8 text-blue-600 mr-3" />
            <h1 className="text-3xl font-bold text-gray-900">My Study Guides</h1>
          </div>
          <Link
            to="/upload"
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Play className="h-4 w-4 mr-2" />
            Create New Guide
          </Link>
        </div>
        <p className="text-gray-600">
          Access all your personalized study guides and continue learning
        </p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
            <span className="text-red-700">{error}</span>
          </div>
        </div>
      )}

      {studyGuides.length === 0 ? (
        <div className="text-center py-12">
          <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Study Guides Yet</h3>
          <p className="text-gray-600 mb-6">
            Upload a video and generate your first personalized study guide
          </p>
          <Link
            to="/upload"
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Play className="h-5 w-5 mr-2" />
            Upload Your First Video
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {studyGuides.map((guide) => (
            <div key={guide.video_id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                      {guide.title}
                    </h3>
                    <div className="flex items-center text-sm text-gray-600 mb-2">
                      <User className="h-4 w-4 mr-1" />
                      <span>{guide.student_name}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteStudyGuide(guide.video_id)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-1" />
                      <span>{formatDuration(guide.duration_seconds)}</span>
                    </div>
                    <div className="flex items-center">
                      <BookOpen className="h-4 w-4 mr-1" />
                      <span>{guide.reading_time_minutes}m read</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>{guide.segments_count} chapters</span>
                    <span>{guide.quiz_count} quiz questions</span>
                  </div>

                  <div className="flex items-center text-xs text-gray-500">
                    <Calendar className="h-3 w-3 mr-1" />
                    <span>{formatDate(guide.created_at)}</span>
                  </div>
                </div>

                <div className="flex space-x-2">
                  <Link
                    to={`/study-guide/${guide.video_id}${guide.profile_id ? `?profile=${guide.profile_id}` : ''}`}
                    className="flex-1 flex items-center justify-center px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View Guide
                  </Link>
                  <Link
                    to={`/study-guide/${guide.video_id}${guide.profile_id ? `?profile=${guide.profile_id}` : ''}`}
                    className="flex items-center justify-center px-3 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <Play className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Helper function to store study guide when one is created
export const addStudyGuideToHistory = (studyGuide: Omit<StudyGuideItem, 'created_at'>) => {
  const guides = JSON.parse(localStorage.getItem('study_guides_history') || '[]')
  const newGuide = {
    ...studyGuide,
    created_at: new Date().toISOString()
  }
  
  // Remove any existing guide with the same video_id
  const filtered = guides.filter((g: StudyGuideItem) => g.video_id !== studyGuide.video_id)
  filtered.unshift(newGuide) // Add to beginning
  
  // Keep only the last 50 guides
  const limited = filtered.slice(0, 50)
  
  localStorage.setItem('study_guides_history', JSON.stringify(limited))
}
