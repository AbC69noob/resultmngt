import { useState, useEffect } from 'react'
import api from '../utils/api'

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('users')
  const [users, setUsers] = useState([])
  const [subjects, setSubjects] = useState([])
  const [terms, setTerms] = useState([])
  const [teachers, setTeachers] = useState([])
  const [teacherSubjects, setTeacherSubjects] = useState({})
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  
  // Form states
  const [userForm, setUserForm] = useState({ 
    username: '', email: '', password: '', role: 'student', 
    name: '', employeeId: '', rollNo: '', class: '', section: '' 
  })
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '', maxMarks: 100 })
  const [termForm, setTermForm] = useState({ name: '', startDate: '', endDate: '' })
  const [showUserForm, setShowUserForm] = useState(false)
  const [showSubjectForm, setShowSubjectForm] = useState(false)
  const [showTermForm, setShowTermForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    fetchData()
  }, [activeTab])

  const fetchData = async () => {
    setLoading(true)
    try {
      if (activeTab === 'users') {
        const response = await api.get('/admin/users')
        setUsers(response.data)
      } else if (activeTab === 'subjects') {
        const response = await api.get('/admin/subjects')
        setSubjects(response.data)
        const teachersResponse = await api.get('/admin/users')
        const teacherList = teachersResponse.data.filter(u => u.role === 'teacher')
        setTeachers(teacherList)
        await fetchTeacherSubjects(teacherList)
      } else if (activeTab === 'terms') {
        const response = await api.get('/admin/terms')
        setTerms(response.data)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      setMessage('Error fetching data')
    } finally {
      setLoading(false)
    }
  }

  const fetchTeacherSubjects = async (teachersList) => {
    try {
      const assignments = {}
      await Promise.all(
        teachersList.map(async (teacher) => {
          const response = await api.get('/teachers/subjects', {
            params: { teacherId: teacher.id }
          })
          assignments[teacher.id] = response.data.map((subject) => subject.id)
        })
      )
      setTeacherSubjects(assignments)
    } catch (error) {
      console.error('Error fetching teacher subjects:', error)
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      await api.post('/admin/users', userForm)
      setMessage('User created successfully!')
      setUserForm({ 
        username: '', email: '', password: '', role: 'student', 
        name: '', employeeId: '', rollNo: '', class: '', section: '' 
      })
      setShowUserForm(false)
      fetchData()
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error creating user')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubject = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (editingId) {
        await api.put(`/admin/subjects/${editingId}`, subjectForm)
        setMessage('Subject updated successfully!')
      } else {
        await api.post('/admin/subjects', subjectForm)
        setMessage('Subject created successfully!')
      }
      setSubjectForm({ code: '', name: '', maxMarks: 100 })
      setShowSubjectForm(false)
      setEditingId(null)
      fetchData()
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error saving subject')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTerm = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (editingId) {
        await api.put(`/admin/terms/${editingId}`, termForm)
        setMessage('Term updated successfully!')
      } else {
        await api.post('/admin/terms', termForm)
        setMessage('Term created successfully!')
      }
      setTermForm({ name: '', startDate: '', endDate: '' })
      setShowTermForm(false)
      setEditingId(null)
      fetchData()
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error saving term')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (type, id) => {
    if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return

    setLoading(true)
    try {
      await api.delete(`/admin/${type}/${id}`)
      setMessage(`${type} deleted successfully!`)
      fetchData()
    } catch (error) {
      setMessage(error.response?.data?.error || `Error deleting ${type}`)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (type, item) => {
    if (type === 'subjects') {
      setSubjectForm({ code: item.code, name: item.name, maxMarks: item.max_marks })
      setEditingId(item.id)
      setShowSubjectForm(true)
    } else if (type === 'terms') {
      setTermForm({ name: item.name, startDate: item.start_date, endDate: item.end_date })
      setEditingId(item.id)
      setShowTermForm(true)
    }
  }

  const handleAssignSubjects = async (teacherId, subjectIds) => {
    setLoading(true)
    try {
      await api.post(`/admin/teachers/${teacherId}/subjects`, { subjectIds })
      setTeacherSubjects((prev) => ({ ...prev, [teacherId]: subjectIds }))
      setMessage('Subjects assigned successfully!')
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error assigning subjects')
    } finally {
      setLoading(false)
    }
  }

  const handleSubjectToggle = async (teacherId, subjectId, checked) => {
    const currentSubjects = teacherSubjects[teacherId] || []
    let updatedSubjects

    if (checked) {
      updatedSubjects = Array.from(new Set([...currentSubjects, subjectId]))
    } else {
      updatedSubjects = currentSubjects.filter((id) => id !== subjectId)
    }

    setTeacherSubjects((prev) => ({ ...prev, [teacherId]: updatedSubjects }))
    await handleAssignSubjects(teacherId, updatedSubjects)
  }

  return (
    <div>
      <h1>Admin Dashboard</h1>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button 
          className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('users')}
        >
          Users
        </button>
        <button 
          className={`btn ${activeTab === 'subjects' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('subjects')}
        >
          Subjects
        </button>
        <button 
          className={`btn ${activeTab === 'terms' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('terms')}
        >
          Terms
        </button>
      </div>

      {message && (
        <div className={`card ${message.includes('Error') ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      {activeTab === 'users' && (
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Users Management</h3>
              <button 
                className="btn btn-primary" 
                onClick={() => {
                  setShowUserForm(!showUserForm)
                  setUserForm({ 
                    username: '', email: '', password: '', role: 'student', 
                    name: '', employeeId: '', rollNo: '', class: '', section: '' 
                  })
                }}
              >
                {showUserForm ? 'Cancel' : 'Create User'}
              </button>
            </div>

            {showUserForm && (
              <form onSubmit={handleCreateUser} style={{ marginTop: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                  <div className="form-group">
                    <label>Username *</label>
                    <input
                      type="text"
                      value={userForm.username}
                      onChange={(e) => setUserForm({...userForm, username: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={userForm.email}
                      onChange={(e) => setUserForm({...userForm, email: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Password *</label>
                    <input
                      type="password"
                      value={userForm.password}
                      onChange={(e) => setUserForm({...userForm, password: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Role *</label>
                    <select
                      value={userForm.role}
                      onChange={(e) => setUserForm({...userForm, role: e.target.value})}
                      required
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Name *</label>
                    <input
                      type="text"
                      value={userForm.name}
                      onChange={(e) => setUserForm({...userForm, name: e.target.value})}
                      required
                    />
                  </div>
                  {userForm.role === 'teacher' && (
                    <div className="form-group">
                      <label>Employee ID *</label>
                      <input
                        type="text"
                        value={userForm.employeeId}
                        onChange={(e) => setUserForm({...userForm, employeeId: e.target.value})}
                        required
                      />
                    </div>
                  )}
                  {userForm.role === 'student' && (
                    <>
                      <div className="form-group">
                        <label>Roll No *</label>
                        <input
                          type="text"
                          value={userForm.rollNo}
                          onChange={(e) => setUserForm({...userForm, rollNo: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Class *</label>
                        <input
                          type="text"
                          value={userForm.class}
                          onChange={(e) => setUserForm({...userForm, class: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Section *</label>
                        <input
                          type="text"
                          value={userForm.section}
                          onChange={(e) => setUserForm({...userForm, section: e.target.value})}
                          required
                        />
                      </div>
                    </>
                  )}
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Creating...' : 'Create User'}
                </button>
              </form>
            )}
          </div>

          <div className="card">
            <h3>All Users</h3>
            {loading ? (
              <p>Loading...</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Name</th>
                      <th>Employee ID / Roll No</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id}>
                        <td>{u.username}</td>
                        <td>{u.email}</td>
                        <td>{u.role}</td>
                        <td>{u.teacher_name || u.student_name || '-'}</td>
                        <td>{u.employee_id || u.roll_no || '-'}</td>
                        <td>
                          <button 
                            className="btn btn-danger" 
                            style={{ padding: '5px 10px', fontSize: '14px' }}
                            onClick={() => handleDelete('users', u.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'subjects' && (
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Subjects Management</h3>
              <button 
                className="btn btn-primary" 
                onClick={() => {
                  setShowSubjectForm(!showSubjectForm)
                  setSubjectForm({ code: '', name: '', maxMarks: 100 })
                  setEditingId(null)
                }}
              >
                {showSubjectForm ? 'Cancel' : 'Create Subject'}
              </button>
            </div>

            {showSubjectForm && (
              <form onSubmit={handleCreateSubject} style={{ marginTop: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                  <div className="form-group">
                    <label>Subject Code *</label>
                    <input
                      type="text"
                      value={subjectForm.code}
                      onChange={(e) => setSubjectForm({...subjectForm, code: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Subject Name *</label>
                    <input
                      type="text"
                      value={subjectForm.name}
                      onChange={(e) => setSubjectForm({...subjectForm, name: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Max Marks</label>
                    <input
                      type="number"
                      value={subjectForm.maxMarks}
                      onChange={(e) => setSubjectForm({...subjectForm, maxMarks: parseInt(e.target.value)})}
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : editingId ? 'Update' : 'Create'}
                </button>
              </form>
            )}
          </div>

          <div className="card">
            <h3>All Subjects</h3>
            {loading ? (
              <p>Loading...</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Max Marks</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjects.map(s => (
                      <tr key={s.id}>
                        <td>{s.code}</td>
                        <td>{s.name}</td>
                        <td>{s.max_marks}</td>
                        <td>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '5px 10px', fontSize: '14px', marginRight: '5px' }}
                            onClick={() => handleEdit('subjects', s)}
                          >
                            Edit
                          </button>
                          <button 
                            className="btn btn-danger" 
                            style={{ padding: '5px 10px', fontSize: '14px' }}
                            onClick={() => handleDelete('subjects', s.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3>Assign Subjects to Teachers</h3>
            {teachers.map(teacher => (
              <div key={teacher.id} style={{ marginBottom: '15px', padding: '15px', background: '#f8f9fa', borderRadius: '4px' }}>
                <strong>{teacher.teacher_name} ({teacher.employee_id})</strong>
                <div style={{ marginTop: '10px' }}>
                  {subjects.map(subject => {
                    const isChecked = teacherSubjects[teacher.id]?.includes(subject.id) || false
                    return (
                      <label key={subject.id} style={{ display: 'inline-block', marginRight: '15px', marginBottom: '5px' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => handleSubjectToggle(teacher.id, subject.id, e.target.checked)}
                        />
                        {subject.name}
                      </label>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'terms' && (
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Terms Management</h3>
              <button 
                className="btn btn-primary" 
                onClick={() => {
                  setShowTermForm(!showTermForm)
                  setTermForm({ name: '', startDate: '', endDate: '' })
                  setEditingId(null)
                }}
              >
                {showTermForm ? 'Cancel' : 'Create Term'}
              </button>
            </div>

            {showTermForm && (
              <form onSubmit={handleCreateTerm} style={{ marginTop: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                  <div className="form-group">
                    <label>Term Name *</label>
                    <input
                      type="text"
                      value={termForm.name}
                      onChange={(e) => setTermForm({...termForm, name: e.target.value})}
                      placeholder="e.g., Term 1 2025"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Start Date *</label>
                    <input
                      type="date"
                      value={termForm.startDate}
                      onChange={(e) => setTermForm({...termForm, startDate: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>End Date *</label>
                    <input
                      type="date"
                      value={termForm.endDate}
                      onChange={(e) => setTermForm({...termForm, endDate: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : editingId ? 'Update' : 'Create'}
                </button>
              </form>
            )}
          </div>

          <div className="card">
            <h3>All Terms</h3>
            {loading ? (
              <p>Loading...</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {terms.map(t => (
                      <tr key={t.id}>
                        <td>{t.name}</td>
                        <td>{t.start_date}</td>
                        <td>{t.end_date}</td>
                        <td>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '5px 10px', fontSize: '14px', marginRight: '5px' }}
                            onClick={() => handleEdit('terms', t)}
                          >
                            Edit
                          </button>
                          <button 
                            className="btn btn-danger" 
                            style={{ padding: '5px 10px', fontSize: '14px' }}
                            onClick={() => handleDelete('terms', t.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

