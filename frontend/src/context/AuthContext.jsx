import { createContext, useContext, useState, useEffect } from 'react'
import api from '../utils/api'

const AuthContext = createContext()

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      fetchUser()
    } else {
      setLoading(false)
    }
  }, [])

  const fetchUser = async () => {
    try {
      const response = await api.get('/auth/me')
      setUser(response.data)
    } catch (error) {
      localStorage.removeItem('token')
      delete api.defaults.headers.common['Authorization']
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password })
      
      // Handle password change required case (status 202)
      if (response.status === 202) {
        const { userId, token, user, requiresPasswordChange } = response.data;
        // Store token temporarily for password change
        localStorage.setItem('token', token);
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        return { 
          success: false, 
          requiresPasswordChange: true,
          userId,
          user,
          message: response.data.message
        };
      }
      
      // Normal login success (status 200)
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);
      return { success: true, user };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed',
        requiresPasswordChange: false
      };
    }
  }

  const changePasswordRequired = async (newPassword) => {
    try {
      await api.post('/auth/change-password-required', { newPassword })
      // Fetch updated user info after password change
      await fetchUser()
      return { success: true, message: 'Password changed successfully' }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to change password' 
      }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
  }

  const value = {
    user,
    loading,
    login,
    logout,
    fetchUser,
    changePasswordRequired
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

