import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'

export default function StudentDashboard() {
  const { user } = useAuth()
  const [terms, setTerms] = useState([])
  const [selectedTerm, setSelectedTerm] = useState('')
  const [marks, setMarks] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    fetchTerms()
    fetchProfile()
  }, [])

  useEffect(() => {
    if (selectedTerm) {
      fetchMarks()
    }
  }, [selectedTerm])

  const fetchTerms = async () => {
    try {
      const response = await api.get('/students/terms')
      setTerms(response.data)
      if (response.data.length > 0) {
        setSelectedTerm(response.data[0].id)
      }
    } catch (error) {
      console.error('Error fetching terms:', error)
    }
  }

  const fetchProfile = async () => {
    try {
      const response = await api.get('/students/profile')
      setProfile(response.data)
    } catch (error) {
      console.error('Error fetching profile:', error)
    }
  }

  const fetchMarks = async () => {
    if (!selectedTerm) return

    setLoading(true)
    try {
      const response = await api.get('/students/marks', {
        params: { termId: selectedTerm }
      })
      setMarks(response.data.marks || response.data)
      setSummary(response.data.summary || null)
    } catch (error) {
      console.error('Error fetching marks:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCSVExport = async () => {
    try {
      const response = await api.get('/csv/export/student-results', {
        params: { termId: selectedTerm },
        responseType: 'blob'
      })

      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      const termName = terms.find(t => t.id == selectedTerm)?.name || 'results'
      link.setAttribute('download', `results_${user.rollNo}_${termName.replace(/\s+/g, '_')}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      console.error('Error exporting CSV:', error)
    }
  }

  return (
    <div>
      <h1>Student Dashboard</h1>

      {profile && (
        <div className="card">
          <h3>Profile</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
            <div>
              <strong>Name:</strong> {profile.name}
            </div>
            <div>
              <strong>Roll No:</strong> {profile.roll_no}
            </div>
            <div>
              <strong>Program:</strong> {profile.program_name}
            </div>
            <div>
              <strong>Batch:</strong> {profile.batch}
            </div>
            <div>
              <strong>Semester:</strong> {profile.semester}
            </div>
            <div>
              <strong>Email:</strong> {profile.email}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <div className="form-group" style={{ margin: 0, flex: '0 0 300px' }}>
            <label>Select Term</label>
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
          {selectedTerm && (
            <button className="btn btn-success" onClick={handleCSVExport}>
              Export Results (CSV)
            </button>
          )}
        </div>
      </div>

      {selectedTerm && (
        <div className="card">
          <h3>Results - {terms.find(t => t.id == selectedTerm)?.name}</h3>
          {loading ? (
            <p>Loading...</p>
          ) : marks.length === 0 ? (
            <p>No marks available for this term</p>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Subject Code</th>
                      <th>Subject Name</th>
                      <th>Marks Obtained</th>
                      <th>Full Marks</th>
                      <th>Percentage</th>
                      <th>Teacher</th>
                      <th>Remark</th>
                    </tr>
                  </thead>
                  <tbody>
                    {marks.map(m => (
                      <tr key={m.id}>
                        <td>{m.subject_code}</td>
                        <td>{m.subject_name}</td>
                        <td>{m.obtained_marks}</td>
                        <td>{m.full_marks}</td>
                        <td>{m.full_marks > 0 ? ((m.obtained_marks / m.full_marks) * 100).toFixed(2) : '0.00'}%</td>
                        <td>{m.teacher_name}</td>
                        <td>{m.remark || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {summary && (
                <div style={{
                  marginTop: '20px',
                  padding: '15px',
                  background: '#f8f9fa',
                  borderRadius: '4px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '15px'
                }}>
                  <div>
                    <strong>Total Obtained:</strong> {summary.totalObtained}
                  </div>
                  <div>
                    <strong>Total Out Of:</strong> {summary.totalOutOf}
                  </div>
                  <div>
                    <strong>Overall Percentage:</strong> {summary.percentage}%
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

