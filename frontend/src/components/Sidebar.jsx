
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Building2,
  Settings,
  LogOut,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { logoutUser } from '../services/employeeApi'
import ConfirmDialog from './ConfirmDialog'

function Sidebar() {
  const navigate = useNavigate()

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Employees', path: '/employees', icon: Users, end: true },
    { name: 'Add Employee', path: '/employees/add', icon: UserPlus },
    { name: 'Posts', path: '/posts', icon: UserPlus },
  ]

  const handleLogout = async () => {
    try {
      setLoggingOut(true)

      await logoutUser()

      toast.success('Logged out successfully')
    } catch (error) {
      console.error('Logout API error:', error)
      toast.error('Session ended locally. Server logout could not be confirmed.')
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setLoggingOut(false)
      setShowLogoutConfirm(false)
      navigate('/login', { replace: true })
    }
  }

  return (
    <>
      <aside className="w-64 min-h-screen bg-slate-900 text-white p-5 hidden md:flex md:flex-col">

        <h1 className="text-2xl font-bold mb-10">
          EMS Portal
        </h1>

        <nav className="space-y-3 flex-1">
          {menuItems.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 p-3 rounded-lg transition ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'hover:bg-slate-800 text-gray-300'
                  }`
                }
              >
                <Icon size={20} />
                {item.name}
              </NavLink>
            )
          })}
        </nav>

        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          className="flex items-center gap-3 p-3 mt-6 text-red-300 hover:bg-slate-800 rounded-lg w-full"
        >
          <LogOut size={20} />
          Logout
        </button>

      </aside>

      <ConfirmDialog
        isOpen={showLogoutConfirm}
        title="Confirm Logout?"
        message="Are you sure you want to log out of your account?"
        confirmText="Yes, Logout"
        cancelText="Cancel"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
        loading={loggingOut}
      />
    </>
  )
}

export default Sidebar
