import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import ChangePasswordModal from './ChangePasswordModal'
import ChangeUsernameModal from './ChangeUsernameModal'
import ChangeEmailModal from './ChangeEmailModal'

function HelpModal({ open, onClose }) {
  if (!open) return null

  return (
    <div style={modalStyles.backdrop}>
      <div style={modalStyles.modal}>
        <div style={modalStyles.header}>
          <h3 style={{ margin: 0 }}>Help & Support</h3>
          <button onClick={onClose} style={modalStyles.closeButton}>×</button>
        </div>
        <div style={{ lineHeight: 1.6 }}>
          <p><strong>Need assistance?</strong></p>
          <ul style={{ paddingLeft: '20px' }}>
            <li>Contact admin for account or role changes</li>
            <li>Use CSV templates for bulk marks upload</li>
            <li>Export results for sharing with parents</li>
            <li>Refer to README for deployment steps</li>
          </ul>
          <p style={{ fontSize: '14px', color: '#555' }}>
            For additional help, email: <a href="mailto:admin@school.com">admin@school.com</a>
          </p>
        </div>
      </div>
    </div>
  )
}

const modalStyles = {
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
  }
}

export default function Layout({ children }) {
  const { user, logout, fetchUser } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showChangeUsername, setShowChangeUsername] = useState(false)
  const [showChangeEmail, setShowChangeEmail] = useState(false)

  const toggleMenu = () => setMenuOpen((prev) => !prev)
  const closeMenu = () => setMenuOpen(false)

  const handleLogout = () => {
    closeMenu()
    logout()
    navigate('/login')
  }

  const handleChangePasswordClick = () => {
    closeMenu()
    setShowChangePassword(true)
  }

  const handleChangeUsernameClick = () => {
    closeMenu()
    setShowChangeUsername(true)
  }

  const handleChangeEmailClick = () => {
    closeMenu()
    setShowChangeEmail(true)
  }

  const handleHelpClick = () => {
    closeMenu()
    setShowHelp(true)
  }

  const getDashboardName = () => {
    if (user?.role === 'admin') return 'Admin Dashboard'
    if (user?.role === 'teacher') return 'Teacher Dashboard'
    if (user?.role === 'student') return 'Student Dashboard'
    return 'Dashboard'
  }

  return (
    <div>
      <nav style={{
        background: '#007bff',
        color: 'white',
        padding: '15px 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div>
          <h2 style={{ margin: 0 }}>Result Management System</h2>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', opacity: 0.9 }}>
            {getDashboardName()} - {user?.name || user?.username}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', position: 'relative' }}>
          <span style={{ fontSize: '14px', letterSpacing: 1 }}>{user?.role?.toUpperCase()}</span>
          <button
            onClick={toggleMenu}
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.4)',
              background: 'rgba(255,255,255,0.2)',
              color: 'white',
              fontSize: '24px',
              lineHeight: '22px',
              cursor: 'pointer'
            }}
            aria-label="Open menu"
          >
            ☰
          </button>
          {menuOpen && (
            <div style={{
              position: 'absolute',
              top: '48px',
              right: 0,
              background: 'white',
              color: '#333',
              borderRadius: '8px',
              boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
              minWidth: '200px',
              zIndex: 20,
              overflow: 'hidden'
            }}>
              <button style={menuItemStyle} onClick={handleChangeUsernameClick}>
                Change Username
              </button>
              <button style={{ ...menuItemStyle, borderTop: '1px solid #eee' }} onClick={handleChangeEmailClick}>
                Change Email
              </button>
              <button style={menuItemStyle} onClick={handleChangePasswordClick}>
                Change Password
              </button>
              <button style={menuItemStyle} onClick={handleHelpClick}>
                Help
              </button>
              <button style={{ ...menuItemStyle, borderTop: '1px solid #eee', color: '#d9534f' }} onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </nav>
      <div className="container" style={{ marginTop: '20px' }}>
        {children}
      </div>
      <ChangeUsernameModal
        open={showChangeUsername}
        onClose={() => setShowChangeUsername(false)}
        onUpdated={() => {
          fetchUser()
          setShowChangeUsername(false)
        }}
      />
      <ChangeEmailModal
        open={showChangeEmail}
        onClose={() => setShowChangeEmail(false)}
        onUpdated={() => {
          fetchUser()
          setShowChangeEmail(false)
        }}
      />
      <ChangePasswordModal open={showChangePassword} onClose={() => setShowChangePassword(false)} />
      <HelpModal open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  )
}

const menuItemStyle = {
  display: 'block',
  width: '100%',
  padding: '12px 16px',
  background: 'none',
  border: 'none',
  textAlign: 'left',
  cursor: 'pointer',
  fontSize: '15px'
}

