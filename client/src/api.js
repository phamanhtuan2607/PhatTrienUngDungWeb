import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api'
})
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('classroom-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function saveSession({ token, user }) {
  localStorage.setItem('classroom-token', token)
  localStorage.setItem('classroom-user', JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem('classroom-token')
  localStorage.removeItem('classroom-user')
}

export default api