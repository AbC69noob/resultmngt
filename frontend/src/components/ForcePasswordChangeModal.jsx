import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function ForcePasswordChangeModal({ open, onClose, onSuccess }) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState({ type: '', message: '' })
  const [loading, setLoading] = useState(false)
  const { changePasswordRequired } = useAuth()

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus({ type: '', message: '' })

    if (!newPassword || !confirmPassword) {
      setStatus({ type: 'error', message: 'Both password fields are required' })
      return
    }

    if (newPassword.length < 8) {
      setStatus({ type: 'error', message: 'Password must be at least 8 characters long' })
      return
    }

    if (!/[a-z]/.test(newPassword)) {
      setStatus({ type: 'error', message: 'Password must contain at least one lowercase letter' })
      return
    }

    if (!/[A-Z]/.test(newPassword)) {
      setStatus({ type: 'error', message: 'Password must contain at least one uppercase letter' })
      return
    }

    if (!/[0-9]/.test(newPassword)) {
      setStatus({ type: 'error', message: 'Password must contain at least one number' })
      return
    }

    if (!/[!@#$%^&*]/.test(newPassword)) {
      setStatus({ type: 'error', message: 'Password must contain at least one special character (!@#$%^&*)' })
      return
    }

    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'Passwords do not match' })
      return
    }

    setLoading(true)
    try {
      const result = await changePasswordRequired(newPassword)
      if (result.success) {
        setStatus({ type: 'success', message: 'Password changed successfully!' })
        setTimeout(() => {
          setNewPassword('')
          setConfirmPassword('')
          onSuccess()
        }, 1500)
      } else {
        setStatus({ type: 'error', message: result.error })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.backdrop}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2 style={{ margin: 0, color: '#d9534f' }}>Password Change Required</h2>
        </div>
        
        <p style={{ fontSize: '14px', color: '#555', marginBottom: '20px' }}>
          This is your first login. For security purposes, you must change your password before continuing.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>New Password *</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="Enter new password"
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
                  fontSize: '12px',
                  padding: '5px 10px'
                }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>Confirm Password *</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Confirm new password"
            />
          </div>

          <div style={{ fontSize: '12px', color: '#666', marginBottom: '15px', padding: '10px', background: '#f8f9fa', borderRadius: '4px' }}>
            <strong>Password requirements:</strong>
            <ul style={{ margin: '5px 0 0 0', paddingLeft: '18px' }}>
              <li>At least 8 characters</li>
              <li>One uppercase letter (A-Z)</li>
              <li>One lowercase letter (a-z)</li>
              <li>One number (0-9)</li>
              <li>One special character (!@#$%^&*)</li>
            </ul>
          </div>

          {status.message && (
            <div className={status.type === 'error' ? 'error' : 'success'} style={{ marginBottom: '15px' }}>
              {status.message}
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%' }} 
            disabled={loading}
          >
            {loading ? 'Changing Password...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000
  },
  modal: {
    background: '#fff',
    borderRadius: '8px',
    padding: '30px',
    width: '100%',
    maxWidth: '450px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
    border: '2px solid #d9534f'
  },
  header: {
    marginBottom: '20px',
    paddingBottom: '15px',
    borderBottom: '2px solid #d9534f'
  }
}
