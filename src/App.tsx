import { useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import Sidebar from './components/Sidebar'
import MergePage from './pages/MergePage'
import SplitPage from './pages/SplitPage'
import PdfToImagesPage from './pages/PdfToImagesPage'
import ImagesToPdfPage from './pages/ImagesToPdfPage'
import ExtractTextPage from './pages/ExtractTextPage'

function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')

  useEffect(() => {
    const root = document.getElementById('root')
    if (!root) return
    root.classList.remove('theme-dark', 'theme-light')
    root.classList.add(theme === 'dark' ? 'theme-dark' : 'theme-light')
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  return (
    <HashRouter>
      <div className="app-root">
        <Sidebar />
        <main className="app-main">
          <div className="app-main-inner">
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginBottom: '1.25rem',
              }}
            >
              <button
                onClick={toggleTheme}
                className={
                  'theme-toggle ' + (theme === 'light' ? 'theme-toggle-light' : 'theme-toggle-dark')
                }
                type="button"
              >
                <span className="theme-toggle-icon">🌞</span>
                <span className="theme-toggle-icon">🌙</span>
                <span className="theme-toggle-knob" />
              </button>
            </div>
            <Routes>
              <Route path="/merge" element={<MergePage />} />
              <Route path="/split" element={<SplitPage />} />
              <Route path="/pdf-to-images" element={<PdfToImagesPage />} />
              <Route path="/images-to-pdf" element={<ImagesToPdfPage />} />
              <Route path="/extract-text" element={<ExtractTextPage />} />
              <Route path="/" element={<Navigate to="/merge" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </HashRouter>
  )
}

export default App
