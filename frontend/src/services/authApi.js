
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_BASE_URL

export const registerUser = (data) => {
  return axios.post(`${API_URL}/register`, data)
}

export const loginUser = (data) => {
  return axios.post(`${API_URL}/login`, data)
}
