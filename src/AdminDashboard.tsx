
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

type Worker = {
  worker_id: string
  full_name: string
  mobile: string
  location: string
  category: string
  availability: string
  created_at: string
}

type Employer = {
  id: string
  business_name: string
  mobile: string
  location: string
  business_type: string
  created_at: string
}

type Job = {
  id: string
  employer_id: string
  title: string
  category: string
  location: string
  salary: string
  work_type: string
  status: string
  created_at: string
}

type Application = {
  id: string
  job_id: string
  worker_name: string
  worker_mobile: string
  worker_location: string
  status: string
  tracking_id: string
  created_at: string
}

type Tab = 'overview' | 'workers' | 'employers' | 'jobs' | 'applications'

type Props = {
  onBack: () => void
}

function AdminDashboard({ onBack }: Props) {
  const [tab, setTab] = useState<Tab>('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authorized, setAuthorized] = useState(false)

  const [workers, setWorkers] = useState<Worker[]>([])
  const [employers, setEmployers] = useState<Employer[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [applications, setApplications] = useState<Application[]>([])

  useEffect(() => {
    const loadAdminDashboard = async () => {
      setLoading(true)
      setError('')

      try {
        // Verify administrator permission in Supabase.
        const { data: isAdmin, error: adminError } =
          await supabase.rpc('is_part_timers_admin')

        if (adminError) throw adminError

        if (isAdmin !== true) {
          setAuthorized(false)
          setError('Access denied. Administrator permission required.')
          return
        }

        setAuthorized(true)

        // Load records only after administrator verification.
        const [
          workerResult,
          employerResult,
          jobResult,
          applicationResult,
        ] = await Promise.all([
          supabase.from('workers')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100),

          supabase.from('employers')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100),

          supabase.from('jobs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100),

          supabase.from('applications')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100),
        ])

        if (workerResult.error) throw workerResult.error
        if (employerResult.error) throw employerResult.error
        if (jobResult.error) throw jobResult.error
        if (applicationResult.error) throw applicationResult.error

        setWorkers((workerResult.data || []) as Worker[])
        setEmployers((employerResult.data || []) as Employer[])
        setJobs((jobResult.data || []) as Job[])
        setApplications((applicationResult.data || []) as Application[])
      } catch (err) {
        console.error('Admin dashboard error:', err)
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load administrator dashboard.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadAdminDashboard()
  }, [])

  const cardStyle = {
    background: '#ffffff',
    padding: '20px',
    borderRadius: '12px',
    border: '1px solid #e5e7eb',
  }

  const buttonStyle = (active: boolean) => ({
    padding: '11px 16px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    background: active ? '#15803d' : '#ffffff',
    color: active ? '#ffffff' : '#374151',
    cursor: 'pointer',
    fontWeight: 600 as const,
  })

  const dateText = (date: string) =>
    new Date(date).toLocaleDateString('en-IN')

  const renderTable = (
    headers: string[],
    rows: (string | number)[][]
  ) => (
    <div style={{ overflowX: 'auto', marginTop: '15px' }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          minWidth: '650px',
          background: '#ffffff',
        }}
      >
        <thead>
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                style={{
                  padding: '13px',
                  textAlign: 'left',
                  background: '#f3f4f6',
                  borderBottom: '1px solid #ddd',
                  fontSize: '14px',
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} style={{ padding: '20px' }}>
                No records found.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={index}>
                {row.map((value, cellIndex) => (
                  <td
                    key={cellIndex}
                    style={{
                      padding: '13px',
                      borderBottom: '1px solid #eee',
                      fontSize: '14px',
                    }}
                  >
                    {value || '-'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <h2>Loading Admin Dashboard...</h2>
      </div>
    )
  }

  if (!authorized) {
    return (
      <div style={{ maxWidth: '600px', margin: '40px auto', padding: '25px' }}>
        <h2>Administrator Access Required</h2>
        <p style={{ color: '#dc2626' }}>{error}</p>
        <button style={buttonStyle(false)} onClick={onBack}>
          Back to Employer Portal
        </button>
      </div>
    )
  }

  return (
    <div
      style={{
        maxWidth: '1250px',
        margin: '30px auto',
        padding: '20px',
        background: '#f8fafc',
        borderRadius: '14px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '15px',
        }}
      >
        <div>
          <h1 style={{ color: '#166534', marginBottom: '5px' }}>
            PART-TIMERS Admin
          </h1>
          <p style={{ color: '#64748b' }}>
            Private administrator dashboard
          </p>
        </div>

        <button style={buttonStyle(false)} onClick={onBack}>
          ← Employer Portal
        </button>
      </div>

      {error && (
        <p style={{ color: '#dc2626', padding: '12px' }}>{error}</p>
      )}

      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          margin: '25px 0',
        }}
      >
        {([
          ['overview', 'Overview'],
          ['workers', 'Workers'],
          ['employers', 'Employers'],
          ['jobs', 'Jobs'],
          ['applications', 'Applications'],
        ] as [Tab, string][]).map(([value, label]) => (
          <button
            key={value}
            style={buttonStyle(tab === value)}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <h2>Dashboard Overview</h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '15px',
              marginTop: '20px',
            }}
          >
            {[
              ['Registered Workers', workers.length],
              ['Registered Employers', employers.length],
              ['Total Jobs', jobs.length],
              ['Total Applications', applications.length],
            ].map(([label, count]) => (
              <div key={String(label)} style={cardStyle}>
                <p style={{ color: '#64748b' }}>{label}</p>
                <h2 style={{ fontSize: '32px', color: '#15803d' }}>
                  {count}
                </h2>
              </div>
            ))}
          </div>

          <div style={{ ...cardStyle, marginTop: '20px' }}>
            <h3>Latest Activity</h3>
            <p>Workers registered: {workers.length}</p>
            <p>Businesses registered: {employers.length}</p>
            <p>Jobs posted: {jobs.length}</p>
            <p>Applications received: {applications.length}</p>
            <small style={{ color: '#64748b' }}>
              Counts reflect the latest 100 records loaded per section.
            </small>
          </div>
        </>
      )}

      {tab === 'workers' && (
        <>
          <h2>Registered Workers ({workers.length})</h2>
          {renderTable(
            ['Worker ID', 'Name', 'Mobile', 'Location', 'Category', 'Availability'],
            workers.map((w) => [
              w.worker_id, w.full_name, w.mobile,
              w.location, w.category, w.availability,
            ])
          )}
        </>
      )}

      {tab === 'employers' && (
        <>
          <h2>Registered Employers ({employers.length})</h2>
          {renderTable(
            ['Business', 'Mobile', 'Location', 'Business Type', 'Registered'],
            employers.map((e) => [
              e.business_name, e.mobile, e.location,
              e.business_type, dateText(e.created_at),
            ])
          )}
        </>
      )}

      {tab === 'jobs' && (
        <>
          <h2>All Jobs ({jobs.length})</h2>
          {renderTable(
            ['Job Title', 'Category', 'Location', 'Salary', 'Work Type', 'Status'],
            jobs.map((j) => [
              j.title, j.category, j.location,
              j.salary, j.work_type, j.status,
            ])
          )}
        </>
      )}

      {tab === 'applications' && (
        <>
          <h2>All Applications ({applications.length})</h2>
          {renderTable(
            ['Tracking ID', 'Worker', 'Mobile', 'Job ID', 'Status', 'Applied'],
            applications.map((a) => [
              a.tracking_id, a.worker_name, a.worker_mobile,
              a.job_id, a.status, dateText(a.created_at),
            ])
          )}
        </>
      )}

      <p
        style={{
          marginTop: '25px',
          color: '#64748b',
          fontSize: '12px',
          textAlign: 'center',
        }}
      >
        PART-TIMERS private administration · Read-only dashboard
      </p>
    </div>
  )
}

export default AdminDashboard
