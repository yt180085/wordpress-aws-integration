import { Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Posts from "./pages/posts/Posts";
import Spinner from './components/Spinner'


function App() {
  return (
    <>
      {/* Global Toast Notifications */}
      <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: '10px',
            background: '#333',
            color: '#fff',
          },
        }}
      />

      {/* Global Page Loading Spinner */}
      <Suspense
        fallback={
          <Spinner
            message="Loading page..."
            fullScreen
          />
        }
      >
        <Routes>
          <Route path="/" element={<Navigate to="/posts" replace />} />
          <Route path="/posts" element={<Posts />} />
        </Routes>
      </Suspense>
    </>
  )
}

export default App