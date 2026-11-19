
import API from './api'

// Profile
export const getProfile = () => {
  return API.get('/profile')
}

// Logout
export const logoutUser = () => {
  return API.post('/logout')
}

// Employee list
export const getEmployees = (filters = {}) => {
  return API.post('/employees/data', filters)
}

// Add employee
export const addEmployee = (data) => {
  return API.post('/employees', data)
}

// Get single employee
export const getEmployee = (id) => {
  return API.get(`/employees/${id}`)
}

// Update employee
export const updateEmployee = (id, data) => {
  return API.put(`/employees/${id}`, data)
}

// Delete employee
export const deleteEmployee = (id) => {
  return API.delete(`/employees/${id}`)
}
