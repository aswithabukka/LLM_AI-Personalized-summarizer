import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { VideoUploadPage } from './pages/VideoUploadPage'
import { StudyGuidePage } from './pages/StudyGuidePage'
import { StudentProfilePage } from './pages/StudentProfilePage'
import { SavedProfilesPage } from './pages/SavedProfilesPage'
import { StudyGuidesPage } from './pages/StudyGuidesPage'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/upload" element={<VideoUploadPage />} />
        <Route path="/profile" element={<StudentProfilePage />} />
        <Route path="/saved-profiles" element={<SavedProfilesPage />} />
        <Route path="/study-guides" element={<StudyGuidesPage />} />
        <Route path="/study-guide/:videoId" element={<StudyGuidePage />} />
      </Routes>
    </Layout>
  )
}

export default App
