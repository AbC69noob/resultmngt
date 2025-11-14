import { useState } from 'react'
import api from '../utils/api'

export default function ChangeUsernameModal({ open, onClose, onUpdated }) {
  const [newUsername, setNewUsername] = useState('')
  const [status, setStatus] = useState({ type: '', message: '' })
  const [loading, setLoading] = useState(false)

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus({ type: '', message: '' })

    if (!newUsername.trim()) {
      setStatus({ type: 'error', message: 'Username cannot be empty' })
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/update-profile', { username: newUsername.trim() })
      setStatus({ type: 'success', message: 'Username updated successfully' })
      setNewUsername('')
      if (onUpdated) {
        onUpdated()
      }
    } catch (error) {
      setStatus({ type: 'error', message: error.response?.data?.error || 'Failed to update username' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.backdrop}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={{ margin: 0 }}>Change Username</h3>
          <button onClick={onClose} style={styles.closeButton}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>New Username</label>
            <input
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              required
            />
          </div>
          {status.message && (
            <div className={status.type === 'error' ? 'error' : 'success'}>
              {status.message}
            </div>
          )}
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 10 }} disabled={loading}>
            {loading ? 'Updating...' : 'Update Username'}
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

