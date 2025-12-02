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

  // Faculty-related states
  const [faculties, setFaculties] = useState([])
  const [selectedFaculty, setSelectedFaculty] = useState(null)
  const [facultySubjects, setFacultySubjects] = useState({}) // { semester: [subjectIds] }
  const [pendingFacultySubjects, setPendingFacultySubjects] = useState({})

  // Teacher section states
  const [selectedTeacherFaculty, setSelectedTeacherFaculty] = useState(null)
  const [selectedTeacher, setSelectedTeacher] = useState(null)
  const [facultySubjectsList, setFacultySubjectsList] = useState([])
  const [teacherAssignments, setTeacherAssignments] = useState({}) // { subjectId: [teacherIds] }
  const [selectedSubjectForAssignment, setSelectedSubjectForAssignment] = useState(null)
  const [filterText, setFilterText] = useState('')

  // Form states
  const [userForm, setUserForm] = useState({
    username: '', email: '', password: '', role: 'student',
    name: '', employeeId: '', rollNo: '', faculty: 'BE Computer', semester: '',
    temporaryAddress: '', permanentAddress: '', qualifications: '', dob: '', status: 'active'
  })
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '', maxMarks: 100 })
  const [termForm, setTermForm] = useState({ name: '', startDate: '', endDate: '' })
  const [showUserForm, setShowUserForm] = useState(false)
  const [showSubjectForm, setShowSubjectForm] = useState(false)
  const [showTermForm, setShowTermForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [selectedSubjectForTeachers, setSelectedSubjectForTeachers] = useState(null)
  const [tempTeacherSelection, setTempTeacherSelection] = useState({})
  const [openDropdownSubjectId, setOpenDropdownSubjectId] = useState(null)
  const [userTypeFilter, setUserTypeFilter] = useState('all')
  const [pendingAssignments, setPendingAssignments] = useState({})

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
        const teacherList = teachersResponse.data
          .filter(u => u.role === 'teacher' && u.teacher_id)
          .map(u => ({ ...u, id: u.teacher_id }))
        setTeachers(teacherList)
        await fetchTeacherSubjects(response.data)
      } else if (activeTab === 'terms') {
        const response = await api.get('/admin/terms')
        setTerms(response.data)
      } else if (activeTab === 'faculties') {
        const [facultiesRes, subjectsRes] = await Promise.all([
          api.get('/admin/faculties'),
          api.get('/admin/subjects')
        ])
        setFaculties(facultiesRes.data)
        setSubjects(subjectsRes.data)
      } else if (activeTab === 'teachers') {
        const [facultiesRes, teachersRes] = await Promise.all([
          api.get('/admin/faculties'),
          api.get('/admin/users')
        ])
        setFaculties(facultiesRes.data)
        const teacherList = teachersRes.data
          .filter(u => u.role === 'teacher' && u.teacher_id)
          .map(u => ({ ...u, id: u.teacher_id }))
        setTeachers(teacherList)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      setMessage('Error fetching data')
    } finally {
      setLoading(false)
    }
  }

  const fetchTeacherSubjects = async (currentSubjects) => {
    try {
      const response = await api.get('/teachers/assignments')
      const assignmentsData = response.data.assignments || []

      const assignments = {}

      // Initialize assignments for all subjects
      if (currentSubjects && Array.isArray(currentSubjects)) {
        currentSubjects.forEach(subject => {
          assignments[subject.id] = []
        })
      }

      assignmentsData.forEach(item => {
        if (item.subject_id && item.teacher_id) {
          if (!assignments[item.subject_id]) {
            assignments[item.subject_id] = []
          }
          if (!assignments[item.subject_id].includes(item.teacher_id)) {
            assignments[item.subject_id].push(item.teacher_id)
          }
        }
      })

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
        name: '', employeeId: '', rollNo: '', faculty: 'BE Computer', semester: '',
        temporaryAddress: '', permanentAddress: '', qualifications: '', dob: '', status: 'active'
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

  const handleAssignSubjectsToTeachers = async (subjectId, teacherIds) => {
    setLoading(true)
    try {
      await api.post(`/admin/subjects/${subjectId}/teachers`, { teacherIds })
      // Update teacherSubjects state: for each teacher, toggle the subjectId
      const newTeacherSubjects = { ...teacherSubjects }
      teachers.forEach(teacher => {
        if (teacherIds.includes(teacher.id)) {
          if (!newTeacherSubjects[teacher.id]) newTeacherSubjects[teacher.id] = []
          if (!newTeacherSubjects[teacher.id].includes(subjectId)) {
            newTeacherSubjects[teacher.id].push(subjectId)
          }
        } else {
          if (newTeacherSubjects[teacher.id]) {
            newTeacherSubjects[teacher.id] = newTeacherSubjects[teacher.id].filter(id => id !== subjectId)
          }
        }
      })
      setTeacherSubjects(newTeacherSubjects)
      setMessage('Teachers assigned successfully!')
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error assigning teachers')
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

  // --- Faculty Management Functions ---

  const handleFacultyChange = async (facultyId) => {
    const faculty = faculties.find(f => f.id === parseInt(facultyId))
    setSelectedFaculty(faculty)

    if (faculty) {
      try {
        const response = await api.get(`/admin/faculties/${faculty.id}/subjects`)
        // Convert response to { semester: [subjectIds] } format
        const currentSubjects = {}
        response.data.forEach(item => {
          if (!currentSubjects[item.semester]) currentSubjects[item.semester] = []
          currentSubjects[item.semester].push(item.subject_id)
        })
        setFacultySubjects(currentSubjects)
        setPendingFacultySubjects(currentSubjects)
      } catch (error) {
        console.error('Error fetching faculty subjects:', error)
        setMessage('Error loading faculty subjects')
      }
    } else {
      setFacultySubjects({})
      setPendingFacultySubjects({})
    }
  }

  const handleSemesterSubjectChange = (semester, subjectId, isChecked) => {
    setPendingFacultySubjects(prev => {
      const currentSemSubjects = prev[semester] || []
      let newSemSubjects

      if (isChecked) {
        newSemSubjects = [...currentSemSubjects, subjectId]
      } else {
        newSemSubjects = currentSemSubjects.filter(id => id !== subjectId)
      }

      return { ...prev, [semester]: newSemSubjects }
    })
  }

  const handleSaveFacultySubjects = async () => {
    if (!selectedFaculty) return

    setLoading(true)
    try {
      await api.post(`/admin/faculties/${selectedFaculty.id}/subjects`, {
        semesterSubjects: pendingFacultySubjects
      })
      setFacultySubjects(pendingFacultySubjects)
      setMessage('Faculty subjects updated successfully!')
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error updating faculty subjects')
    } finally {
      setLoading(false)
    }
  }

  // --- Fetch Faculty Subjects ---
  const fetchFacultySubjects = async (facultyId) => {
    try {
      const response = await api.get(`/admin/faculties/${facultyId}/subjects`)
      setFacultySubjectsList(response.data)
    } catch (error) {
      console.error('Error fetching faculty subjects:', error)
      setMessage('Error loading faculty subjects')
    }
  }

  // --- Teacher Assignment Functions ---

  const handleTeacherFacultyChange = async (facultyId) => {
    const faculty = faculties.find(f => f.id === parseInt(facultyId))
    setSelectedTeacherFaculty(faculty)

    if (faculty) {
      try {
        const response = await api.get(`/admin/faculties/${faculty.id}/subjects`)
        setFacultySubjectsList(response.data)

        // Clear assignments - user will set them manually
        setTeacherAssignments({})
      } catch (error) {
        console.error('Error fetching faculty subjects:', error)
      }
    } else {
      setFacultySubjectsList([])
      setTeacherAssignments({})
    }
  }

  const handleTeacherAssignmentChange = (subjectId, teacherId) => {
    setTeacherAssignments(prev => ({
      ...prev,
      [subjectId]: teacherId ? [parseInt(teacherId)] : []
    }))
  }

  const handleSaveTeacherAssignments = async () => {
    setLoading(true)
    try {
      const promises = Object.entries(teacherAssignments).map(([subjectId, teacherIds]) => {
        return api.post(`/admin/subjects/${subjectId}/teachers`, { teacherIds })
      })

      await Promise.all(promises)
      setMessage('Teachers assigned successfully!')
      setTeacherAssignments({})
      // Refresh data
      if (selectedTeacherFaculty) {
        handleTeacherFacultyChange(selectedTeacherFaculty.id)
      }
      fetchTeacherSubjects(subjects)
    } catch (error) {
      setMessage('Error assigning teachers')
      console.error(error)
    } finally {
      setLoading(false)
    }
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
        <button
          className={`btn ${activeTab === 'faculties' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('faculties')}
        >
          Faculties
        </button>
        <button
          className={`btn ${activeTab === 'teachers' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('teachers')}
        >
          Teachers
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
                    name: '', employeeId: '', rollNo: '', faculty: 'BE Computer', semester: '',
                    temporaryAddress: '', permanentAddress: '', qualifications: '', dob: '', status: 'active'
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
                      onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Password *</label>
                    <input
                      type="password"
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Role *</label>
                    <select
                      value={userForm.role}
                      onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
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
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                      required
                    />
                  </div>
                  {userForm.role === 'teacher' && (
                    <>
                      <div className="form-group">
                        <label>Employee ID *</label>
                        <input
                          type="text"
                          value={userForm.employeeId}
                          onChange={(e) => setUserForm({ ...userForm, employeeId: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Temporary Address</label>
                        <textarea
                          value={userForm.temporaryAddress}
                          onChange={(e) => setUserForm({ ...userForm, temporaryAddress: e.target.value })}
                          rows="2"
                        />
                      </div>
                      <div className="form-group">
                        <label>Permanent Address</label>
                        <textarea
                          value={userForm.permanentAddress}
                          onChange={(e) => setUserForm({ ...userForm, permanentAddress: e.target.value })}
                          rows="2"
                        />
                      </div>
                      <div className="form-group">
                        <label>Qualifications</label>
                        <input
                          type="text"
                          value={userForm.qualifications}
                          onChange={(e) => setUserForm({ ...userForm, qualifications: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label>Date of Birth</label>
                        <input
                          type="date"
                          value={userForm.dob}
                          onChange={(e) => setUserForm({ ...userForm, dob: e.target.value })}
                        />
                      </div>
                    </>
                  )}
                  {userForm.role === 'student' && (
                    <>
                      <div className="form-group">
                        <label>Roll No *</label>
                        <input
                          type="text"
                          value={userForm.rollNo}
                          onChange={(e) => setUserForm({ ...userForm, rollNo: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Faculty *</label>
                        <select
                          value={userForm.faculty}
                          onChange={(e) => setUserForm({ ...userForm, faculty: e.target.value })}
                          required
                        >
                          <option value="">Select Faculty</option>
                          <option value="BE Computer">BE Computer</option>
                          <option value="BE Civil">BE Civil</option>
                          <option value="BCA">BCA</option>
                          <option value="BBA">BBA</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Semester *</label>
                        <input
                          type="text"
                          value={userForm.semester}
                          onChange={(e) => setUserForm({ ...userForm, semester: e.target.value })}
                          placeholder="e.g., 1, 2, 3, 4"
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0 }}>All Users</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <label style={{ margin: 0, fontWeight: 'bold' }}>Filter by User Type:</label>
                <select
                  value={userTypeFilter}
                  onChange={(e) => setUserTypeFilter(e.target.value)}
                  style={{ padding: '8px 12px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc', cursor: 'pointer' }}
                >
                  <option value="all">All Users</option>
                  <option value="admin">Admin</option>
                  <option value="teacher">Teachers</option>
                  <option value="student">Students</option>
                </select>
              </div>
            </div>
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
                    {users
                      .filter(u => userTypeFilter === 'all' || u.role === userTypeFilter)
                      .map(u => (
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
                      onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Subject Name *</label>
                    <input
                      type="text"
                      value={subjectForm.name}
                      onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Max Marks</label>
                    <input
                      type="number"
                      value={subjectForm.maxMarks}
                      onChange={(e) => setSubjectForm({ ...subjectForm, maxMarks: parseInt(e.target.value) })}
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
            <h3>Assign Teachers to Subjects</h3>
            {loading ? (
              <p>Loading...</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Subject Code</th>
                      <th>Subject Name</th>
                      <th>Max Marks</th>
                      <th>Assigned Teachers</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjects.map(subject => {
                      const assignedTeacherIds = teacherSubjects[subject.id] || [];
                      const assignedTeachers = teachers.filter(t => assignedTeacherIds.includes(t.id));
                      const isDropdownOpen = openDropdownSubjectId === subject.id;

                      return (
                        <tr key={subject.id}>
                          <td>{subject.code}</td>
                          <td>{subject.name}</td>
                          <td>{subject.max_marks}</td>
                          <td>
                            <div>
                              {assignedTeachers.length === 0 ? (
                                <em style={{ color: '#999' }}>No teachers assigned</em>
                              ) : (
                                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '14px' }}>
                                  {assignedTeachers.map(t => (
                                    <li key={t.id}>{t.teacher_name}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </td>
                          <td style={{ position: 'relative' }}>
                            <div style={{ position: 'relative', display: 'inline-block' }}>
                              <button
                                className="btn btn-secondary"
                                style={{ padding: '5px 10px', fontSize: '14px', minWidth: '120px' }}
                                onClick={() => {
                                  setOpenDropdownSubjectId(isDropdownOpen ? null : subject.id);
                                  if (!isDropdownOpen) {
                                    setTempTeacherSelection({});
                                    teachers.forEach(t => {
                                      setTempTeacherSelection(prev => ({
                                        ...prev,
                                        [t.id]: assignedTeacherIds.includes(t.id)
                                      }));
                                    });
                                  }
                                }}
                              >
                                Select Teachers ▼
                              </button>

                              {isDropdownOpen && (
                                <div style={{
                                  position: 'absolute',
                                  top: '100%',
                                  left: 0,
                                  background: 'white',
                                  border: '1px solid #ccc',
                                  borderRadius: '4px',
                                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                  zIndex: 1000,
                                  minWidth: '250px',
                                  maxHeight: '400px',
                                  display: 'flex',
                                  flexDirection: 'column'
                                }}>
                                  <div style={{ padding: '10px', borderBottom: '1px solid #eee' }}>
                                    <strong style={{ fontSize: '12px' }}>Choose Teachers:</strong>
                                  </div>
                                  <div style={{ overflowY: 'auto', flex: 1 }}>
                                    {teachers.map(teacher => (
                                      <label
                                        key={teacher.id}
                                        style={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          padding: '8px 10px',
                                          cursor: 'pointer',
                                          borderBottom: '1px solid #f0f0f0',
                                          userSelect: 'none'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = '#f5f5f5'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={tempTeacherSelection[teacher.id] || false}
                                          onChange={(e) => {
                                            const newSelection = {
                                              ...tempTeacherSelection,
                                              [teacher.id]: e.target.checked
                                            };
                                            setTempTeacherSelection(newSelection);

                                            // Update pending assignments with the new selection
                                            const selectedTeacherIds = Object.keys(newSelection)
                                              .filter(key => newSelection[key])
                                              .map(Number);

                                            setPendingAssignments(prev => ({
                                              ...prev,
                                              [subject.id]: selectedTeacherIds
                                            }));
                                          }}
                                          style={{ marginRight: '8px', cursor: 'pointer' }}
                                        />
                                        <span style={{ fontSize: '13px' }}>
                                          {teacher.teacher_name}
                                        </span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {Object.keys(pendingAssignments).length > 0 && (
              <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '8px 16px', fontSize: '14px' }}
                  onClick={() => {
                    setOpenDropdownSubjectId(null);
                    setPendingAssignments({});
                    setTempTeacherSelection({});
                  }}
                >
                  Cancel All
                </button>
                <button
                  className="btn btn-primary"
                  style={{ padding: '8px 16px', fontSize: '14px' }}
                  onClick={async () => {
                    for (const [subjectId, teacherIds] of Object.entries(pendingAssignments)) {
                      await handleAssignSubjectsToTeachers(parseInt(subjectId), teacherIds);
                    }
                    setOpenDropdownSubjectId(null);
                    setPendingAssignments({});
                    setTempTeacherSelection({});
                  }}
                  disabled={loading}
                >
                  Save All Changes
                </button>
              </div>
            )}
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
                      onChange={(e) => setTermForm({ ...termForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Start Date *</label>
                    <input
                      type="date"
                      value={termForm.startDate}
                      onChange={(e) => setTermForm({ ...termForm, startDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>End Date *</label>
                    <input
                      type="date"
                      value={termForm.endDate}
                      onChange={(e) => setTermForm({ ...termForm, endDate: e.target.value })}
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

      {
        activeTab === 'faculties' && (
          <div>
            <div className="card">
              <h3>Faculty - Subject Mapping by Semester</h3>

              <div style={{ marginBottom: '20px' }}>
                <label>Select Faculty:</label>
                <select
                  value={selectedFaculty?.id || ''}
                  onChange={(e) => {
                    handleFacultyChange(e.target.value)
                  }}
                  style={{ padding: '8px', marginLeft: '10px', minWidth: '200px' }}
                >
                  <option value="">-- Choose Faculty --</option>
                  {faculties.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              {selectedFaculty && (
                <div>
                  <h4>Map Subjects to Semesters</h4>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(semester => (
                    <div key={semester} style={{ marginBottom: '20px', padding: '15px', border: '1px solid #ddd', borderRadius: '5px' }}>
                      <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '10px' }}>Semester {semester}:</label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                        {subjects.map(subject => (
                          <div key={subject.id} style={{ display: 'flex', alignItems: 'center' }}>
                            <input
                              type="checkbox"
                              id={`subject-sem${semester}-${subject.id}`}
                              checked={(pendingFacultySubjects[semester] || []).includes(subject.id)}
                              onChange={(e) => {
                                const currentSubjects = pendingFacultySubjects[semester] || []
                                let updatedSubjects
                                if (e.target.checked) {
                                  updatedSubjects = [...currentSubjects, subject.id]
                                } else {
                                  updatedSubjects = currentSubjects.filter(id => id !== subject.id)
                                }
                                setPendingFacultySubjects(prev => ({
                                  ...prev,
                                  [semester]: updatedSubjects
                                }))
                              }}
                            />
                            <label htmlFor={`subject-sem${semester}-${subject.id}`} style={{ marginLeft: '5px' }}>
                              {subject.code} - {subject.name}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        setPendingFacultySubjects({})
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={async () => {
                        // Validation: Check for duplicate subjects across semesters
                        const subjectUsage = {} // { subjectId: [semester1, semester2] }

                        Object.entries(pendingFacultySubjects).forEach(([semester, subjectIds]) => {
                          if (Array.isArray(subjectIds)) {
                            subjectIds.forEach(sId => {
                              if (!subjectUsage[sId]) subjectUsage[sId] = []
                              subjectUsage[sId].push(semester)
                            })
                          }
                        })

                        const duplicates = []
                        Object.entries(subjectUsage).forEach(([sId, semesters]) => {
                          if (semesters.length > 1) {
                            const subject = subjects.find(s => s.id === parseInt(sId))
                            duplicates.push({
                              name: subject ? subject.name : 'Unknown Subject',
                              semesters: semesters.sort((a, b) => a - b)
                            })
                          }
                        })

                        if (duplicates.length > 0) {
                          const warningMsg = duplicates.map(d =>
                            `• ${d.name} is selected in Semesters: ${d.semesters.join(', ')}`
                          ).join('\n')
                          alert(`Warning: You cannot select the same subject in multiple semesters for the same faculty.\n\n${warningMsg}\n\nPlease remove the duplicates and try again.`)
                          return
                        }

                        try {
                          setLoading(true)
                          await api.post(`/admin/faculties/${selectedFaculty.id}/subjects`, {
                            semesterSubjects: pendingFacultySubjects
                          })
                          setMessage('Faculty subjects saved successfully!')
                          setPendingFacultySubjects({})
                          setSelectedFaculty(null)
                        } catch (error) {
                          setMessage(error.response?.data?.error || 'Error saving faculty subjects')
                        } finally {
                          setLoading(false)
                        }
                      }}
                      disabled={loading}
                    >
                      Save Faculty Configuration
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      }

      {
        activeTab === 'teachers' && (
          <div>
            <div className="card">
              <h3>Assign Teachers to Faculty Subjects</h3>

              <div style={{ marginBottom: '20px' }}>
                <label>Select Faculty:</label>
                <select
                  value={selectedTeacherFaculty?.id || ''}
                  onChange={(e) => {
                    const fac = faculties.find(f => f.id === parseInt(e.target.value))
                    setSelectedTeacherFaculty(fac)
                    setFacultySubjectsList([])
                    setSelectedSubjectForAssignment(null)
                    if (e.target.value) {
                      fetchFacultySubjects(parseInt(e.target.value))
                    }
                  }}
                  style={{ padding: '8px', marginLeft: '10px', minWidth: '300px' }}
                >
                  <option value="">-- Choose Faculty --</option>
                  {faculties.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              {selectedTeacherFaculty && (
                <div>
                  <div style={{ maxHeight: '600px', overflowY: 'auto', marginBottom: '20px' }}>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(semester => {
                      const semesterSubjects = facultySubjectsList.filter(fs =>
                        fs.semester === semester &&
                        (fs.name.toLowerCase().includes(filterText.toLowerCase()) || fs.code.toLowerCase().includes(filterText.toLowerCase()))
                      )

                      if (semesterSubjects.length === 0) return null

                      return (
                        <div key={semester} style={{ marginBottom: '25px' }}>
                          <div style={{
                            backgroundColor: '#2196f3',
                            color: 'white',
                            padding: '10px 15px',
                            borderRadius: '5px',
                            fontWeight: 'bold',
                            marginBottom: '15px'
                          }}>
                            Semester {semester}
                          </div>

                          <div style={{ display: 'grid', gap: '15px' }}>
                            {semesterSubjects.map(fs => (
                              <div
                                key={fs.id}
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: '2fr 3fr',
                                  gap: '15px',
                                  alignItems: 'center',
                                  padding: '15px',
                                  backgroundColor: 'white',
                                  border: '1px solid #e0e0e0',
                                  borderRadius: '5px'
                                }}
                              >
                                <div>
                                  <div style={{ fontWeight: 'bold', color: '#333', marginBottom: '5px' }}>
                                    {fs.code}
                                  </div>
                                  <div style={{ fontSize: '14px', color: '#666' }}>
                                    {fs.name}
                                  </div>
                                </div>

                                <div>
                                  <select
                                    value={teacherAssignments[fs.subject_id]?.[0] || ''}
                                    onChange={(e) => {
                                      const teacherId = e.target.value ? parseInt(e.target.value) : null
                                      setTeacherAssignments(prev => ({
                                        ...prev,
                                        [fs.subject_id]: teacherId ? [teacherId] : []
                                      }))
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '10px',
                                      border: '1px solid #ddd',
                                      borderRadius: '4px',
                                      fontSize: '14px'
                                    }}
                                  >
                                    <option value="">-- Select Teacher --</option>
                                    {teachers.map(t => (
                                      <option key={t.id} value={t.id}>{t.teacher_name}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Save Changes Button */}
                  <div style={{
                    position: 'sticky',
                    bottom: 0,
                    backgroundColor: 'white',
                    padding: '15px 0',
                    borderTop: '2px solid #e0e0e0',
                    display: 'flex',
                    gap: '10px',
                    justifyContent: 'flex-end'
                  }}>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        setTeacherAssignments({})
                      }}
                    >
                      Clear All
                    </button>
                    <button
                      className="btn btn-primary"
                      style={{ padding: '10px 30px' }}
                      disabled={loading || Object.keys(teacherAssignments).length === 0}
                      onClick={async () => {
                        try {
                          setLoading(true)
                          // Save teacher assignments for each subject
                          for (const [subjectId, teacherIds] of Object.entries(teacherAssignments)) {
                            if (teacherIds.length > 0) {
                              await api.post(`/admin/subjects/${subjectId}/teachers`, { teacherIds })
                            }
                          }
                          setMessage('Teacher assignments saved successfully!')
                          setTeacherAssignments({})
                        } catch (error) {
                          setMessage(error.response?.data?.error || 'Error saving teacher assignments')
                        } finally {
                          setLoading(false)
                        }
                      }}
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      }
    </div>
  )
}