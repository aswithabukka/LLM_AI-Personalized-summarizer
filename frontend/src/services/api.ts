import axios from 'axios'

const API_BASE_URL = 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds timeout
})

export interface VideoMetadata {
  id: string
  title: string
  duration_seconds: number
  url?: string
}

export interface StudentProfile {
  name: string
  age_band: string
  goals: string[]
  interests: string[]
  background_knowledge: 'novice' | 'intermediate' | 'advanced'
  strengths: string[]
  weaknesses: string[]
  learning_style: ('visual' | 'verbal' | 'hands_on' | 'example_first')[]
  language_pref: string
  constraints?: string
}

export interface ProcessingStatus {
  video_id: string
  status: 'uploaded' | 'processing' | 'transcribing' | 'segmenting' | 'generating' | 'completed' | 'failed'
  progress: number
  message: string
  created_at: string
  updated_at: string
}

export interface VideoUploadResponse {
  video_id: string
  status: string
  message: string
  metadata?: VideoMetadata
}

export interface StudyGuideSegment {
  title: string
  start_sec: number
  end_sec: number
  why_this_matters: string
  key_points: string[]
  explanation: string
  analogy_or_example: string
  glossary: { term: string; definition: string }[]
  slide_ref?: string
  evidence_snippets: { ts_start: number; ts_end: number; quote: string }[]
}

export interface PersonalizedStudyGuide {
  video_id: string
  student_name: string
  personalization_summary: string
  duration_seconds: number
  reading_time_minutes: number
  high_level_overview: string[]
  segments: StudyGuideSegment[]
  worked_examples: any[]
  misconceptions_and_fixes: any[]
  practice_plan: any
  quiz: any[]
  follow_up: any[]
  safety_notes: string
}

// Video Upload APIs
export const uploadVideoFromUrl = async (url: string): Promise<VideoUploadResponse> => {
  const response = await api.post('/api/videos/upload-url', null, {
    params: { url }
  })
  return response.data
}

export const uploadVideoFile = async (file: File): Promise<VideoUploadResponse> => {
  const formData = new FormData()
  formData.append('file', file)
  
  const response = await api.post('/api/videos/upload-file', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return response.data
}

// Processing Status API
export const getProcessingStatus = async (videoId: string): Promise<ProcessingStatus> => {
  const response = await api.get(`/api/videos/${videoId}/status`)
  return response.data
}

// Study Guide APIs
export const generateStudyGuide = async (
  videoId: string,
  studentProfile: StudentProfile,
  task: string = 'study_guide'
): Promise<PersonalizedStudyGuide> => {
  const response = await api.post(`/api/videos/${videoId}/study-guide`, studentProfile, {
    params: { task }
  })
  return response.data
}

// Transcript and Keyframes APIs
export const getTranscript = async (videoId: string) => {
  const response = await api.get(`/api/videos/${videoId}/transcript`)
  return response.data
}

export const getKeyframes = async (videoId: string) => {
  const response = await api.get(`/api/videos/${videoId}/keyframes`)
  return response.data
}

// Student Profile Storage (localStorage for now)
export const saveStudentProfile = (profile: StudentProfile) => {
  localStorage.setItem('studentProfile', JSON.stringify(profile))
}

export const getStudentProfile = (): StudentProfile | null => {
  const stored = localStorage.getItem('studentProfile')
  return stored ? JSON.parse(stored) : null
}

export const clearStudentProfile = () => {
  localStorage.removeItem('studentProfile')
}
