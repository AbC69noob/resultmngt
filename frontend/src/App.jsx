import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'
import TeacherDashboard from './pages/TeacherDashboard'
import StudentDashboard from './pages/StudentDashboard'
import AdminDashboard from './pages/AdminDashboard'
import Layout from './components/Layout'

function PrivateRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="container" style={{ textAlign: 'center', padding: '50px' }}>Loading...</div>
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <div className="container" style={{ textAlign: 'center', padding: '50px' }}>Access Denied</div>
  }

  return children
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login /> : <Navigate to={`/${user.role}`} />} />
      
      <Route path="/teacher" element={
        <PrivateRoute allowedRoles={['teacher', 'admin']}>
          <Layout>
            <TeacherDashboard />
          </Layout>
        </PrivateRoute>
      } />
      
      <Route path="/student" element={
        <PrivateRoute allowedRoles={['student', 'admin']}>
          <Layout>
            <StudentDashboard />
          </Layout>
        </PrivateRoute>
      } />
      
      <Route path="/admin" element={
        <PrivateRoute allowedRoles={['admin']}>
          <Layout>
            <AdminDashboard />
          </Layout>
        </PrivateRoute>
      } />
      
      <Route path="/" element={<Navigate to={user ? `/${user.role}` : '/login'} />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  )
}

export default App

