import { useState } from 'react'

export default function ForgotPasswordModal({ open, onClose }) {
  const [selectedOption, setSelectedOption] = useState('admin')

  if (!open) return null

  return (
    <div style={styles.backdrop}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={{ margin: 0 }}>Forgot Password</h3>
          <button onClick={onClose} style={styles.closeButton}>×</button>
        </div>

        <p style={{ marginBottom: '15px', lineHeight: 1.5 }}>
          Choose the most convenient option to reset your password:
        </p>

        <div className="form-group">
          <label>Reset via</label>
          <select value={selectedOption} onChange={(e) => setSelectedOption(e.target.value)}>
            <option value="admin">Contact School Admin</option>
            <option value="email">Email Support</option>
            <option value="instructions">Manual Reset Steps</option>
          </select>
        </div>

        {selectedOption === 'admin' && (
          <div style={styles.infoBox}>
            <p style={{ margin: 0 }}>
              Please reach out to the school administrator to reset your account. They can assign a temporary password or create a new one for you.
            </p>
          </div>
        )}

        {selectedOption === 'email' && (
          <div style={styles.infoBox}>
            <p style={{ margin: 0 }}>
              Email <strong>admin@school.com</strong> with your registered username, roll number or employee ID. Support will respond with next steps.
            </p>
          </div>
        )}

        {selectedOption === 'instructions' && (
          <div style={styles.infoBox}>
            <ol style={{ margin: 0, paddingLeft: '18px' }}>
              <li>Contact admin to verify your identity</li>
              <li>Admin runs <code>npm run reset-admin</code> (if applicable)</li>
              <li>Login using the temporary password and change it immediately</li>
            </ol>
          </div>
        )}

        <button className="btn btn-primary" style={{ width: '100%', marginTop: '20px' }} onClick={onClose}>
          Got it
        </button>
      </div>
    </div>
  )
}

const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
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
    maxWidth: '420px',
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
  },
  infoBox: {
    background: '#f8f9fa',
    borderRadius: '6px',
    padding: '12px',
    fontSize: '14px',
    lineHeight: 1.5
  }
}

