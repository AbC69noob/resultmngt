import { useState } from 'react'
import api from '../utils/api'

export default function ChangeEmailModal({ open, onClose, onUpdated }) {
  const [newEmail, setNewEmail] = useState('')
  const [status, setStatus] = useState({ type: '', message: '' })
  const [loading, setLoading] = useState(false)

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus({ type: '', message: '' })

    if (!newEmail.trim()) {
      setStatus({ type: 'error', message: 'Email cannot be empty' })
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/update-profile', { email: newEmail.trim() })
      setStatus({ type: 'success', message: 'Email updated successfully' })
      setNewEmail('')
      if (onUpdated) {
        onUpdated()
      }
    } catch (error) {
      setStatus({ type: 'error', message: error.response?.data?.error || 'Failed to update email' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.backdrop}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={{ margin: 0 }}>Change Email</h3>
          <button onClick={onClose} style={styles.closeButton}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>New Email</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
            />
          </div>
          {status.message && (
            <div className={status.type === 'error' ? 'error' : 'success'}>
              {status.message}
            </div>
          )}
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 10 }} disabled={loading}>
            {loading ? 'Updating...' : 'Update Email'}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  backdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    background: 'rgba(0,0,0,0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    background: '#fff',
    borderRadius: '8px',
    padding: '20px',
    width: '100%',
    maxWidth: '400px',
    boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px'
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    lineHeight: 1
  }
}

