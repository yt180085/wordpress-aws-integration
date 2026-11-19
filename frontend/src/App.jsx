import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Posts from "./pages/posts/Posts";
import Spinner from './components/Spinner'

// Lazy-loaded pages
const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const AddEmployee = lazy(() => import('./pages/AddEmployee'))
const EmployeeList = lazy(() => import('./pages/Employees'))
const EditEmployee = lazy(() => import('./pages/EditEmployee'))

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
          <Route path="/" element={<Navigate to="/login" replace />} />

          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/posts" element={<Posts />} />
          <Route path="/employees/add" element={<AddEmployee />} />
          <Route path="/employees" element={<EmployeeList />} />
          <Route path="/employees/edit/:id" element={<EditEmployee />} />
        </Routes>
      </Suspense>
    </>
  )
}

export default App