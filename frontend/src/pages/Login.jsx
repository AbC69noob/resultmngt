import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import ForgotPasswordModal from '../components/ForgotPasswordModal'
import ForcePasswordChangeModal from '../components/ForcePasswordChangeModal'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForcePasswordChange, setShowForcePasswordChange] = useState(false)
  const [tempLoginData, setTempLoginData] = useState(null)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await login(username, password)
    
    if (result.success) {
      navigate(`/${result.user.role}`)
    } else if (result.requiresPasswordChange) {
      setTempLoginData({ user: result.user, userId: result.userId })
      setShowForcePasswordChange(true)
    } else {
      setError(result.error)
    }
    
    setLoading(false)
  }

  const handlePasswordChangeSuccess = () => {
    setShowForcePasswordChange(false)
    if (tempLoginData?.user) {
      navigate(`/${tempLoginData.user.role}`)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '400px' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#333' }}>
          Result Management System
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Username or Email</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="Enter username or email"
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter password"
                style={{ paddingRight: '45px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#666',
                  fontSize: '14px',
                  padding: '5px 10px',
                  textDecoration: 'underline'
                }}
                onMouseEnter={(e) => e.target.style.color = '#007bff'}
                onMouseLeave={(e) => e.target.style.color = '#666'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          {error && <div className="error">{error}</div>}
          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '10px' }}
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
          <div style={{ marginTop: '10px', textAlign: 'right' }}>
            <button
              type="button"
              onClick={() => setShowForgotPassword(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#007bff',
                cursor: 'pointer',
                fontSize: '14px',
                textDecoration: 'underline'
              }}
            >
              Forgot password?
            </button>
          </div>
        </form>
        <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '4px', fontSize: '14px' }}>
          <strong>Default Admin:</strong><br />
          Username: admin<br />
          Password: admin123
        </div>
      </div>
      <ForgotPasswordModal open={showForgotPassword} onClose={() => setShowForgotPassword(false)} />
      <ForcePasswordChangeModal 
        open={showForcePasswordChange} 
        onClose={() => setShowForcePasswordChange(false)}
        onSuccess={handlePasswordChangeSuccess}
      />
    </div>
  )
}

