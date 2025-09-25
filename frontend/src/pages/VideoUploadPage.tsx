import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Upload, Link as LinkIcon, Loader2, CheckCircle, AlertCircle, Users, User, BookOpen } from 'lucide-react'
import { uploadVideoFromUrl, uploadVideoFile, getProcessingStatus } from '../services/api'

interface SavedProfile {
  profile_id: string
  name: string
  grade: string
  school_type: string
  specialties: string
}

export function VideoUploadPage() {
  const navigate = useNavigate()
  const [uploadMethod, setUploadMethod] = useState<'url' | 'file'>('url')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<{
    status: 'idle' | 'uploading' | 'processing' | 'completed' | 'error'
    message: string
    progress: number
    videoId?: string
  }>({
    status: 'idle',
    message: '',
    progress: 0
  })
  
  // Profile selection state
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([])
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null)
  const [profileSelectionMode, setProfileSelectionMode] = useState<'saved' | 'manual'>('manual')
  const [loadingProfiles, setLoadingProfiles] = useState(false)

  useEffect(() => {
    loadSavedProfiles()
  }, [])

  const loadSavedProfiles = async () => {
    try {
      setLoadingProfiles(true)
      const response = await fetch('http://localhost:8000/api/profiles')
      const data = await response.json()
      setSavedProfiles(data.profiles || [])
    } catch (error) {
      console.error('Failed to load saved profiles:', error)
    } finally {
      setLoadingProfiles(false)
    }
  }

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!url.trim()) return

    setIsUploading(true)
    setUploadStatus({ status: 'uploading', message: 'Starting upload...', progress: 0 })

    try {
      const response = await uploadVideoFromUrl(url)
      setUploadStatus({
        status: 'processing',
        message: 'Video uploaded, processing...',
        progress: 20,
        videoId: response.video_id
      })

      // Poll for processing status
      pollProcessingStatus(response.video_id)
    } catch (error) {
      setUploadStatus({
        status: 'error',
        message: error instanceof Error ? error.message : 'Upload failed',
        progress: 0
      })
      setIsUploading(false)
    }
  }

  const handleFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return

    setIsUploading(true)
    setUploadStatus({ status: 'uploading', message: 'Uploading file...', progress: 0 })

    try {
      const response = await uploadVideoFile(file)
      setUploadStatus({
        status: 'processing',
        message: 'File uploaded, processing...',
        progress: 20,
        videoId: response.video_id
      })

      // Poll for processing status
      pollProcessingStatus(response.video_id)
    } catch (error) {
      setUploadStatus({
        status: 'error',
        message: error instanceof Error ? error.message : 'Upload failed',
        progress: 0
      })
      setIsUploading(false)
    }
  }

  const pollProcessingStatus = async (videoId: string) => {
    const maxAttempts = 120 // 10 minutes with 5-second intervals
    let attempts = 0

    const poll = async () => {
      try {
        const status = await getProcessingStatus(videoId)
        
        setUploadStatus({
          status: status.status === 'completed' ? 'completed' : 'processing',
          message: `${status.message} (${status.progress}%)`,
          progress: status.progress,
          videoId
        })

        if (status.status === 'completed') {
          setIsUploading(false)
          
          if (profileSelectionMode === 'saved' && selectedProfile) {
            // For saved profiles, generate study guide automatically using the profile
            setTimeout(async () => {
              try {
                setUploadStatus({
                  status: 'processing',
                  message: 'Generating personalized study guide...',
                  progress: 95,
                  videoId
                })
                
                // Generate study guide using the selected profile
                const response = await fetch(`http://localhost:8000/api/profiles/${selectedProfile}/study-guide?video_id=${videoId}`, {
                  method: 'POST'
                })
                
                if (response.ok) {
                  // Redirect to study guide with profile context
                  navigate(`/study-guide/${videoId}?profile=${selectedProfile}`)
                } else {
                  throw new Error('Failed to generate study guide')
                }
              } catch (error) {
                setUploadStatus({
                  status: 'error',
                  message: 'Failed to generate study guide',
                  progress: 0
                })
              }
            }, 1000)
          } else {
            // For manual profiles, redirect to normal study guide generation
            setTimeout(() => {
              navigate(`/study-guide/${videoId}`)
            }, 2000)
          }
        } else if (status.status === 'failed') {
          setUploadStatus({
            status: 'error',
            message: status.message,
            progress: 0
          })
          setIsUploading(false)
        } else if (attempts < maxAttempts) {
          attempts++
          setTimeout(poll, 5000) // Poll every 5 seconds
        } else {
          setUploadStatus({
            status: 'error',
            message: 'Processing timeout',
            progress: 0
          })
          setIsUploading(false)
        }
      } catch (error) {
        setUploadStatus({
          status: 'error',
          message: 'Failed to check processing status',
          progress: 0
        })
        setIsUploading(false)
      }
    }

    poll()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      // Check file type
      const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/webm']
      if (!allowedTypes.includes(selectedFile.type)) {
        alert('Please select a valid video file (MP4, AVI, MOV, WMV, WebM)')
        return
      }
      
      // Check file size (limit to 500MB)
      if (selectedFile.size > 500 * 1024 * 1024) {
        alert('File size must be less than 500MB')
        return
      }
      
      setFile(selectedFile)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <Upload className="h-12 w-12 text-blue-600 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Upload Video</h1>
        <p className="text-gray-600">
          Upload a video or provide a YouTube URL to generate your personalized study guide
        </p>
      </div>

      {/* Profile Selection Section */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <Users className="h-5 w-5 mr-2" />
              Choose Student Profile
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Select how you want to personalize the study guide generation
            </p>
          </div>
          <Link
            to="/saved-profiles"
            className="flex items-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <BookOpen className="h-4 w-4 mr-1" />
            View All Profiles
          </Link>
        </div>

        <div className="flex space-x-4 mb-4">
          <button
            onClick={() => setProfileSelectionMode('manual')}
            className={`flex items-center px-4 py-2 rounded-lg border transition-colors ${
              profileSelectionMode === 'manual'
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <User className="h-4 w-4 mr-2" />
            Manual Profile
          </button>
          <button
            onClick={() => setProfileSelectionMode('saved')}
            className={`flex items-center px-4 py-2 rounded-lg border transition-colors ${
              profileSelectionMode === 'saved'
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Users className="h-4 w-4 mr-2" />
            Saved Profile ({savedProfiles.length})
          </button>
        </div>

        {profileSelectionMode === 'saved' && (
          <div>
            {loadingProfiles ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600 mr-2" />
                <span className="text-gray-600">Loading profiles...</span>
              </div>
            ) : savedProfiles.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-3">
                {savedProfiles.map((profile) => (
                  <div
                    key={profile.profile_id}
                    onClick={() => setSelectedProfile(profile.profile_id)}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedProfile === profile.profile_id
                        ? 'bg-blue-50 border-blue-300'
                        : 'bg-white border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900">{profile.name}</h3>
                      {selectedProfile === profile.profile_id && (
                        <CheckCircle className="h-4 w-4 text-blue-600" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{profile.grade} • {profile.school_type}</p>
                    <p className="text-xs text-gray-500 mt-1">{profile.specialties}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500">
                <Users className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p>No saved profiles found</p>
                <p className="text-sm">Upload profiles using the API or create one manually</p>
              </div>
            )}
          </div>
        )}

        {profileSelectionMode === 'manual' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-blue-800 text-sm">
              <strong>Manual Profile Mode:</strong> After video processing completes, you'll be redirected to create a student profile manually, then generate the personalized study guide.
            </p>
          </div>
        )}

        {profileSelectionMode === 'saved' && selectedProfile && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800 text-sm">
              <strong>Selected Profile:</strong> {savedProfiles.find(p => p.profile_id === selectedProfile)?.name}
              <br />
              The study guide will be automatically generated using this profile's personalization settings.
            </p>
          </div>
        )}
      </div>

      {/* Upload Method Selection */}
      <div className="mb-6">
        <div className="flex space-x-4">
          <button
            onClick={() => setUploadMethod('url')}
            className={`flex items-center px-4 py-2 rounded-lg font-medium transition-colors ${
              uploadMethod === 'url'
                ? 'bg-blue-100 text-blue-700 border-2 border-blue-300'
                : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
            }`}
          >
            <LinkIcon className="h-4 w-4 mr-2" />
            YouTube URL
          </button>
          <button
            onClick={() => setUploadMethod('file')}
            className={`flex items-center px-4 py-2 rounded-lg font-medium transition-colors ${
              uploadMethod === 'file'
                ? 'bg-blue-100 text-blue-700 border-2 border-blue-300'
                : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
            }`}
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload File
          </button>
        </div>
      </div>

      {/* URL Upload Form */}
      {uploadMethod === 'url' && (
        <form onSubmit={handleUrlSubmit} className="space-y-4">
          <div>
            <label htmlFor="url" className="block text-sm font-medium text-gray-700 mb-2">
              YouTube Video URL
            </label>
            <input
              type="url"
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isUploading}
              required
            />
          </div>
          <button
            type="submit"
            disabled={isUploading || !url.trim() || (profileSelectionMode === 'saved' && !selectedProfile)}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isUploading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <LinkIcon className="h-4 w-4 mr-2" />
            )}
            {isUploading ? 'Processing...' : 'Process Video'}
          </button>
        </form>
      )}

      {/* File Upload Form */}
      {uploadMethod === 'file' && (
        <form onSubmit={handleFileSubmit} className="space-y-4">
          <div>
            <label htmlFor="file" className="block text-sm font-medium text-gray-700 mb-2">
              Video File
            </label>
            <input
              type="file"
              id="file"
              onChange={handleFileChange}
              accept="video/*"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isUploading}
              required
            />
            {file && (
              <p className="text-sm text-gray-600 mt-2">
                Selected: {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isUploading || !file || (profileSelectionMode === 'saved' && !selectedProfile)}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isUploading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 mr-2" />
            )}
            {isUploading ? 'Processing...' : 'Process Video'}
          </button>
        </form>
      )}

      {/* Upload Status */}
      {uploadStatus.status !== 'idle' && (
        <div className="mt-6">
          <div className={`p-4 rounded-lg border ${
            uploadStatus.status === 'error' 
              ? 'bg-red-50 border-red-200' 
              : uploadStatus.status === 'completed'
              ? 'bg-green-50 border-green-200'
              : 'bg-blue-50 border-blue-200'
          }`}>
            <div className="flex items-center mb-2">
              {uploadStatus.status === 'error' ? (
                <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
              ) : uploadStatus.status === 'completed' ? (
                <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
              ) : (
                <Loader2 className="h-5 w-5 text-blue-500 mr-2 animate-spin" />
              )}
              <span className={`font-medium ${
                uploadStatus.status === 'error' 
                  ? 'text-red-700' 
                  : uploadStatus.status === 'completed'
                  ? 'text-green-700'
                  : 'text-blue-700'
              }`}>
                {uploadStatus.message}
              </span>
            </div>
            
            {uploadStatus.status === 'processing' && (
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadStatus.progress}%` }}
                />
              </div>
            )}

            {profileSelectionMode === 'saved' && selectedProfile && uploadStatus.status === 'completed' && (
              <div className="mt-3 p-3 bg-white rounded border">
                <p className="text-sm text-gray-700">
                  <strong>Using Profile:</strong> {savedProfiles.find(p => p.profile_id === selectedProfile)?.name}
                  <br />
                  <span className="text-gray-600">Study guide will be generated automatically with personalized content.</span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
