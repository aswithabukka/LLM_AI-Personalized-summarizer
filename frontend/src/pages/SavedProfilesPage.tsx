import React, { useState, useEffect } from 'react'
import { Users, Eye, Brain, BookOpen, Target, AlertCircle, Loader2 } from 'lucide-react'

interface SavedProfile {
  profile_id: string
  name: string
  grade: string
  school_type: string
  specialties: string
}

interface DetailedProfile {
  profile_id: string
  name: string
  img?: string
  grade: string
  school_type: string
  specialties: string
  academic_performance: {
    grades: string
    assessment_scores: string
    attendance: string
  }
  goals: string[]
  challenges: string[]
  interests: string
  background_knowledge: string
  learning_style: string[]
}

interface ProfileAnalysis {
  profile_id: string
  student_name: string
  learning_approach: string
  personalization_strategy: string
  key_motivators: string[]
  content_adaptations: string[]
  analogy_themes: string[]
  difficulty_level: string
  engagement_tactics: string[]
}

export function SavedProfilesPage() {
  const [profiles, setProfiles] = useState<SavedProfile[]>([])
  const [selectedProfile, setSelectedProfile] = useState<DetailedProfile | null>(null)
  const [profileAnalysis, setProfileAnalysis] = useState<ProfileAnalysis | null>(null)
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadProfiles()
  }, [])

  const loadProfiles = async () => {
    try {
      setLoading(true)
      const response = await fetch('http://localhost:8000/api/profiles')
      const data = await response.json()
      setProfiles(data.profiles || [])
    } catch (err) {
      setError('Failed to load profiles')
      console.error('Error loading profiles:', err)
    } finally {
      setLoading(false)
    }
  }

  const viewProfile = async (profileId: string) => {
    try {
      const response = await fetch(`http://localhost:8000/api/profiles/${profileId}`)
      const profile = await response.json()
      setSelectedProfile(profile)
      setProfileAnalysis(null)
    } catch (err) {
      setError('Failed to load profile details')
      console.error('Error loading profile:', err)
    }
  }

  const analyzeProfile = async (profileId: string) => {
    try {
      setAnalyzing(true)
      const response = await fetch(`http://localhost:8000/api/profiles/${profileId}/analysis`)
      const analysis = await response.json()
      setProfileAnalysis(analysis)
    } catch (err) {
      setError('Failed to analyze profile')
      console.error('Error analyzing profile:', err)
    } finally {
      setAnalyzing(false)
    }
  }

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case 'novice': return 'bg-green-100 text-green-800'
      case 'intermediate': return 'bg-yellow-100 text-yellow-800'
      case 'advanced': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
          <p className="text-gray-600">Loading saved profiles...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <Users className="h-8 w-8 text-blue-600 mr-3" />
          <h1 className="text-3xl font-bold text-gray-900">Saved Student Profiles</h1>
        </div>
        <p className="text-gray-600">
          View detailed student profiles and their AI-generated personalization strategies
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

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profiles List */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b">
              <h2 className="text-lg font-semibold text-gray-900">Available Profiles ({profiles.length})</h2>
            </div>
            <div className="divide-y max-h-96 overflow-y-auto">
              {profiles.map((profile) => (
                <div
                  key={profile.profile_id}
                  className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedProfile?.profile_id === profile.profile_id ? 'bg-blue-50 border-r-4 border-blue-500' : ''
                  }`}
                  onClick={() => viewProfile(profile.profile_id)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900">{profile.name}</h3>
                    <Eye className="h-4 w-4 text-gray-400" />
                  </div>
                  <p className="text-sm text-gray-600">{profile.grade} • {profile.school_type}</p>
                  <p className="text-xs text-gray-500 mt-1">{profile.specialties}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="lg:col-span-2">
          {selectedProfile ? (
            <div className="space-y-6">
              {/* Profile Header */}
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{selectedProfile.name}</h2>
                    <p className="text-gray-600">{selectedProfile.grade} • {selectedProfile.school_type}</p>
                  </div>
                  <button
                    onClick={() => analyzeProfile(selectedProfile.profile_id)}
                    disabled={analyzing}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {analyzing ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Brain className="h-4 w-4 mr-2" />
                    )}
                    {analyzing ? 'Analyzing...' : 'AI Analysis'}
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Academic Performance</h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="font-medium">Grades:</span> {selectedProfile.academic_performance.grades}</p>
                      <p><span className="font-medium">Assessment Scores:</span> {selectedProfile.academic_performance.assessment_scores}</p>
                      <p><span className="font-medium">Attendance:</span> {selectedProfile.academic_performance.attendance}</p>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Learning Profile</h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="font-medium">Specialties:</span> {selectedProfile.specialties}</p>
                      <p><span className="font-medium">Background:</span> 
                        <span className={`ml-2 px-2 py-1 rounded text-xs ${getDifficultyColor(selectedProfile.background_knowledge)}`}>
                          {selectedProfile.background_knowledge}
                        </span>
                      </p>
                      <p><span className="font-medium">Learning Style:</span> {selectedProfile.learning_style.join(', ')}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid md:grid-cols-3 gap-4">
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2 flex items-center">
                      <Target className="h-4 w-4 mr-1" />
                      Goals
                    </h3>
                    <ul className="text-sm space-y-1">
                      {selectedProfile.goals.map((goal, index) => (
                        <li key={index} className="flex items-start">
                          <span className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-2 flex-shrink-0" />
                          {goal}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2 flex items-center">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      Challenges
                    </h3>
                    <ul className="text-sm space-y-1">
                      {selectedProfile.challenges.map((challenge, index) => (
                        <li key={index} className="flex items-start">
                          <span className="w-2 h-2 bg-orange-500 rounded-full mt-2 mr-2 flex-shrink-0" />
                          {challenge}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Interests</h3>
                    <p className="text-sm text-gray-700">{selectedProfile.interests}</p>
                  </div>
                </div>
              </div>

              {/* AI Analysis */}
              {profileAnalysis && (
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                    <Brain className="h-5 w-5 mr-2 text-purple-600" />
                    AI Personalization Analysis
                  </h2>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Learning Approach</h3>
                      <p className="text-sm text-gray-700 mb-4">{profileAnalysis.learning_approach}</p>

                      <h3 className="font-semibold text-gray-900 mb-2">Key Motivators</h3>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {profileAnalysis.key_motivators.map((motivator, index) => (
                          <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                            {motivator}
                          </span>
                        ))}
                      </div>

                      <h3 className="font-semibold text-gray-900 mb-2">Analogy Themes</h3>
                      <div className="flex flex-wrap gap-2">
                        {profileAnalysis.analogy_themes.map((theme, index) => (
                          <span key={index} className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                            {theme}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Personalization Strategy</h3>
                      <p className="text-sm text-gray-700 mb-4">{profileAnalysis.personalization_strategy}</p>

                      <h3 className="font-semibold text-gray-900 mb-2">Content Adaptations</h3>
                      <ul className="text-sm space-y-1 mb-4">
                        {profileAnalysis.content_adaptations.slice(0, 4).map((adaptation, index) => (
                          <li key={index} className="flex items-start">
                            <span className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 mr-2 flex-shrink-0" />
                            {adaptation}
                          </li>
                        ))}
                      </ul>

                      <h3 className="font-semibold text-gray-900 mb-2">Engagement Tactics</h3>
                      <ul className="text-sm space-y-1">
                        {profileAnalysis.engagement_tactics.slice(0, 4).map((tactic, index) => (
                          <li key={index} className="flex items-start">
                            <span className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 mr-2 flex-shrink-0" />
                            {tactic}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
              <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Profile</h3>
              <p className="text-gray-600">Choose a student profile from the list to view details and AI analysis</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
