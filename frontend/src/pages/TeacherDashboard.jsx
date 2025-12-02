import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'

export default function TeacherDashboard() {
  const { user } = useAuth()
  const [subjects, setSubjects] = useState([])
  const [students, setStudents] = useState([])
  const [terms, setTerms] = useState([])
  const [selectedSubject, setSelectedSubject] = useState('')
  const [selectedTerm, setSelectedTerm] = useState('')
  const [marks, setMarks] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [showUploadForm, setShowUploadForm] = useState(false)
  const [uploadData, setUploadData] = useState({ studentId: '', obtainedMarks: '', fullMarks: '', remark: '' })

  useEffect(() => {
    fetchSubjects()
    fetchStudents()
    fetchTerms()
  }, [])

  useEffect(() => {
    if (selectedSubject && selectedTerm) {
      fetchMarks()
    }
  }, [selectedSubject, selectedTerm])

  const fetchSubjects = async () => {
    try {
      const response = await api.get('/teachers/subjects')
      setSubjects(response.data)
    } catch (error) {
      console.error('Error fetching subjects:', error)
    }
  }

  const fetchStudents = async () => {
    try {
      const response = await api.get('/teachers/students')
      setStudents(response.data)
    } catch (error) {
      console.error('Error fetching students:', error)
    }
  }

  const fetchTerms = async () => {
    try {
      const response = await api.get('/admin/terms')
      setTerms(response.data)
    } catch (error) {
      console.error('Error fetching terms:', error)
    }
  }

  const fetchMarks = async () => {
    if (!selectedSubject || !selectedTerm) return

    setLoading(true)
    try {
      const response = await api.get('/teachers/marks', {
        params: { subjectId: selectedSubject, termId: selectedTerm }
      })
      setMarks(response.data)
    } catch (error) {
      console.error('Error fetching marks:', error)
      setMessage('Error fetching marks')
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      await api.post('/teachers/marks', {
        ...uploadData,
        subjectId: selectedSubject,
        termId: selectedTerm,
        obtained_marks: parseFloat(uploadData.obtainedMarks),
        full_marks: parseFloat(uploadData.fullMarks) || undefined
      })
      setMessage('Marks uploaded successfully!')
      setUploadData({ studentId: '', obtainedMarks: '', fullMarks: '', remark: '' })
      setShowUploadForm(false)
      fetchMarks()
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error uploading marks')
    } finally {
      setLoading(false)
    }
  }

  const handleCSVImport = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    formData.append('subjectId', selectedSubject)
    formData.append('termId', selectedTerm)

    setLoading(true)
    setMessage('')

    try {
      const response = await api.post('/csv/import/marks', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setMessage(`CSV import completed: ${response.data.imported} imported, ${response.data.errors} errors`)
      fetchMarks()
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error importing CSV')
    } finally {
      setLoading(false)
      e.target.value = ''
    }
  }

  const handleCSVExport = async () => {
    if (!selectedSubject || !selectedTerm) {
      setMessage('Please select subject and term')
      return
    }

    try {
      const response = await api.get('/csv/export/marks', {
        params: { subjectId: selectedSubject, termId: selectedTerm },
        responseType: 'blob'
      })

      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `marks_${selectedSubject}_${selectedTerm}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      setMessage('CSV exported successfully!')
    } catch (error) {
      setMessage('Error exporting CSV')
    }
  }

  return (
    <div>
      <h1>Teacher Dashboard</h1>

      <div className="card">
        <h3>Select Subject and Term</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
          <div className="form-group">
            <label>Subject</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
            >
              <option value="">Select Subject</option>
              {subjects.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Term</label>
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
            >
              <option value="">Select Term</option>
              {terms.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>

        {selectedSubject && selectedTerm && (
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              onClick={() => setShowUploadForm(!showUploadForm)}
            >
              {showUploadForm ? 'Cancel' : 'Upload Marks'}
            </button>
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              Import CSV
              <input
                type="file"
                accept=".csv"
                onChange={handleCSVImport}
                style={{ display: 'none' }}
              />
            </label>
            <button className="btn btn-success" onClick={handleCSVExport}>
              Export CSV
            </button>
          </div>
        )}
      </div>

      {message && (
        <div className={`card ${message.includes('Error') ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      {showUploadForm && selectedSubject && selectedTerm && (
        <div className="card">
          <h3>Upload Marks</h3>
          <form onSubmit={handleUpload}>
            <div className="form-group">
              <label>Student</label>
              <select
                value={uploadData.studentId}
                onChange={(e) => setUploadData({ ...uploadData, studentId: e.target.value })}
                required
              >
                <option value="">Select Student</option>
                {students.map(s => (
                  <option key={s.id} value={s.id}>{s.name} (Roll: {s.roll_no})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Marks Obtained</label>
              <input
                type="number"
                step="0.01"
                value={uploadData.obtainedMarks}
                onChange={(e) => setUploadData({ ...uploadData, obtainedMarks: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Out Of (optional, defaults to subject max marks)</label>
              <input
                type="number"
                step="0.01"
                value={uploadData.fullMarks}
                onChange={(e) => setUploadData({ ...uploadData, fullMarks: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Remark (optional)</label>
              <textarea
                value={uploadData.remark}
                onChange={(e) => setUploadData({ ...uploadData, remark: e.target.value })}
                rows="3"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Uploading...' : 'Upload'}
            </button>
          </form>
        </div>
      )}

      {selectedSubject && selectedTerm && (
        <div className="card">
          <h3>Marks List</h3>
          {loading ? (
            <p>Loading...</p>
          ) : marks.length === 0 ? (
            <p>No marks uploaded yet</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>Marks Obtained</th>
                    <th>Out Of</th>
                    <th>Percentage</th>
                    <th>Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {marks.map(m => (
                    <tr key={m.id}>
                      <td>{m.roll_no}</td>
                      <td>{m.student_name}</td>
                      <td>{m.obtained_marks}</td>
                      <td>{m.full_marks}</td>
                      <td>{m.full_marks > 0 ? ((m.obtained_marks / m.full_marks) * 100).toFixed(2) : '0.00'}%</td>
                      <td>{m.remark || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

