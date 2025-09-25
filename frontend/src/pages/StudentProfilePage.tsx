import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, Save, Trash2 } from 'lucide-react'
import { StudentProfile, saveStudentProfile, getStudentProfile, clearStudentProfile } from '../services/api'

export function StudentProfilePage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<StudentProfile>({
    name: '',
    age_band: '',
    goals: [],
    interests: [],
    background_knowledge: 'novice',
    strengths: [],
    weaknesses: [],
    learning_style: [],
    language_pref: 'en-US',
    constraints: ''
  })

  const [newGoal, setNewGoal] = useState('')
  const [newInterest, setNewInterest] = useState('')
  const [newStrength, setNewStrength] = useState('')
  const [newWeakness, setNewWeakness] = useState('')

  useEffect(() => {
    const savedProfile = getStudentProfile()
    if (savedProfile) {
      setProfile(savedProfile)
    }
  }, [])

  const handleSave = () => {
    if (!profile.name.trim()) {
      alert('Please enter your name')
      return
    }
    
    saveStudentProfile(profile)
    alert('Profile saved successfully!')
  }

  const handleClear = () => {
    if (confirm('Are you sure you want to clear your profile?')) {
      clearStudentProfile()
      setProfile({
        name: '',
        age_band: '',
        goals: [],
        interests: [],
        background_knowledge: 'novice',
        strengths: [],
        weaknesses: [],
        learning_style: [],
        language_pref: 'en-US',
        constraints: ''
      })
    }
  }

  const addToArray = (field: keyof StudentProfile, value: string, setter: (value: string) => void) => {
    if (value.trim()) {
      const currentArray = profile[field] as string[]
      setProfile({
        ...profile,
        [field]: [...currentArray, value.trim()]
      })
      setter('')
    }
  }

  const removeFromArray = (field: keyof StudentProfile, index: number) => {
    const currentArray = profile[field] as string[]
    setProfile({
      ...profile,
      [field]: currentArray.filter((_, i) => i !== index)
    })
  }

  const toggleLearningStyle = (style: 'visual' | 'verbal' | 'hands_on' | 'example_first') => {
    const currentStyles = profile.learning_style
    const newStyles = currentStyles.includes(style)
      ? currentStyles.filter(s => s !== style)
      : [...currentStyles, style]
    
    setProfile({ ...profile, learning_style: newStyles })
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-sm p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <User className="h-8 w-8 text-blue-600 mr-3" />
            <h1 className="text-2xl font-bold text-gray-900">Student Profile</h1>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleClear}
              className="flex items-center px-4 py-2 text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Clear
            </button>
            <button
              onClick={handleSave}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Save className="h-4 w-4 mr-2" />
              Save Profile
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Basic Information */}
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter your name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Age Band</label>
              <select
                value={profile.age_band}
                onChange={(e) => setProfile({ ...profile, age_band: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select age band</option>
                <option value="middle_school">Middle School</option>
                <option value="high_school">High School</option>
                <option value="college">College</option>
                <option value="graduate">Graduate</option>
                <option value="professional">Professional</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Background Knowledge</label>
              <select
                value={profile.background_knowledge}
                onChange={(e) => setProfile({ ...profile, background_knowledge: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="novice">Novice - New to the subject</option>
                <option value="intermediate">Intermediate - Some experience</option>
                <option value="advanced">Advanced - Experienced learner</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Learning Style</label>
              <div className="space-y-2">
                {[
                  { value: 'visual', label: 'Visual - Learn through images, diagrams, charts' },
                  { value: 'verbal', label: 'Verbal - Learn through reading and listening' },
                  { value: 'hands_on', label: 'Hands-on - Learn through practice and experimentation' },
                  { value: 'example_first', label: 'Example-first - Learn through concrete examples' }
                ].map((style) => (
                  <label key={style.value} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={profile.learning_style.includes(style.value as any)}
                      onChange={() => toggleLearningStyle(style.value as any)}
                      className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="text-sm text-gray-700">{style.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Constraints</label>
              <input
                type="text"
                value={profile.constraints || ''}
                onChange={(e) => setProfile({ ...profile, constraints: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., <10 min summary, focus on practical applications"
              />
            </div>
          </div>

          {/* Learning Preferences */}
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-900">Learning Preferences</h2>

            {/* Goals */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Learning Goals</label>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add a learning goal"
                  onKeyPress={(e) => e.key === 'Enter' && addToArray('goals', newGoal, setNewGoal)}
                />
                <button
                  onClick={() => addToArray('goals', newGoal, setNewGoal)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.goals.map((goal, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                  >
                    {goal}
                    <button
                      onClick={() => removeFromArray('goals', index)}
                      className="ml-2 text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Interests */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Interests</label>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add an interest (for analogies)"
                  onKeyPress={(e) => e.key === 'Enter' && addToArray('interests', newInterest, setNewInterest)}
                />
                <button
                  onClick={() => addToArray('interests', newInterest, setNewInterest)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((interest, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800"
                  >
                    {interest}
                    <button
                      onClick={() => removeFromArray('interests', index)}
                      className="ml-2 text-green-600 hover:text-green-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Strengths */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Strengths</label>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={newStrength}
                  onChange={(e) => setNewStrength(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add a strength"
                  onKeyPress={(e) => e.key === 'Enter' && addToArray('strengths', newStrength, setNewStrength)}
                />
                <button
                  onClick={() => addToArray('strengths', newStrength, setNewStrength)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.strengths.map((strength, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-purple-100 text-purple-800"
                  >
                    {strength}
                    <button
                      onClick={() => removeFromArray('strengths', index)}
                      className="ml-2 text-purple-600 hover:text-purple-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Weaknesses */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Areas for Improvement</label>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={newWeakness}
                  onChange={(e) => setNewWeakness(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add an area to focus on"
                  onKeyPress={(e) => e.key === 'Enter' && addToArray('weaknesses', newWeakness, setNewWeakness)}
                />
                <button
                  onClick={() => addToArray('weaknesses', newWeakness, setNewWeakness)}
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.weaknesses.map((weakness, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-orange-100 text-orange-800"
                  >
                    {weakness}
                    <button
                      onClick={() => removeFromArray('weaknesses', index)}
                      className="ml-2 text-orange-600 hover:text-orange-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
