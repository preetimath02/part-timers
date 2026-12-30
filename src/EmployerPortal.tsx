
import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './supabase'
import AdminDashboard from './AdminDashboard'

type EmployerProfile = {
  business_name: string
  mobile: string
  location: string
  business_type: string
}

type Job = {
  id: string
  title: string
  category: string
  location: string
  salary: string
  work_type: string
  status: string
  description: string
}

type Application = {
  id: string
  job_id: string
  worker_name: string
  worker_mobile: string
  worker_location: string
  status: string
  created_at: string
  job_title: string
}

type JobFormValues = {
  title: string
  description: string
  category: string
  location: string
  salary: string
  work_type: string
}

const categories = [
  'Restaurant',
  'Retail Shops',
  'Delivery',
  'IT & Remote',
  'Data Entry',
  'Event Staff',
  'Office Assistant',
  'Clinic Support',
]

const workTypes = [
  'Part-time',
  'Flexible hours',
  'Temporary',
  'Work from Home',
  'Weekend',
]

const emptyJobForm: JobFormValues = {
  title: '',
  description: '',
  category: '',
  location: '',
  salary: '',
  work_type: 'Part-time',
}

function validateJobValues(values: JobFormValues) {
  const cleanTitle = values.title.trim()
  const cleanDescription = values.description.trim()
  const cleanLocation = values.location.trim()
  const cleanSalary = values.salary.trim()

  if (cleanTitle.length < 3 || cleanTitle.length > 80) {
    return 'Job title must contain between 3 and 80 characters.'
  }

  if (!/[a-zA-Z]/.test(cleanTitle)) {
    return 'Please enter a meaningful job title.'
  }

  if (/^(.)\1{4,}$/i.test(cleanTitle)) {
    return 'Please enter a valid job title.'
  }

  if (cleanDescription.length < 30) {
    return 'Job description must contain at least 30 characters.'
  }

  if (cleanDescription.length > 3000) {
    return 'Job description cannot exceed 3000 characters.'
  }

  const words = cleanDescription.split(/\s+/).filter(Boolean)

  if (words.length < 8) {
    return 'Please describe the job using at least 8 words.'
  }

  if (!/[a-zA-Z]/.test(cleanDescription)) {
    return 'Please enter a meaningful job description.'
  }

  if (cleanLocation.length < 2 || cleanLocation.length > 100) {
    return 'Location must contain between 2 and 100 characters.'
  }

  if (!/[a-zA-Z]/.test(cleanLocation)) {
    return 'Please enter a valid job location.'
  }

  if (!cleanSalary || cleanSalary.length > 50) {
    return 'Please enter a valid salary.'
  }

  if (!/\d/.test(cleanSalary)) {
    return 'Salary must include a numeric amount.'
  }

  if (!/^[\p{L}\p{N}\s₹,.\-–+\/()]+$/u.test(cleanSalary)) {
    return 'Salary contains unsupported characters.'
  }

  if (!categories.includes(values.category)) {
    return 'Please select a valid job category.'
  }

  if (!workTypes.includes(values.work_type)) {
    return 'Please select a valid work type.'
  }

  return ''
}

function EmployerPortal() {
  const [mode, setMode] = useState<'register' | 'login'>('register')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [businessName, setBusinessName] = useState('')
  const [mobile, setMobile] = useState('')
  const [location, setLocation] = useState('')
  const [businessType, setBusinessType] = useState('')

  const [profile, setProfile] = useState<EmployerProfile | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [applications, setApplications] = useState<Application[]>([])

  // Admin dashboard access
  const [isAdmin, setIsAdmin] = useState(false)
  const [showAdminDashboard, setShowAdminDashboard] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [jobLocation, setJobLocation] = useState('')
  const [salary, setSalary] = useState('')
  const [workType, setWorkType] = useState('Part-time')

  const [editingJobId, setEditingJobId] = useState('')
  const [editForm, setEditForm] = useState<JobFormValues>(emptyJobForm)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [updatingApplicationId, setUpdatingApplicationId] = useState('')
  const [updatingJobId, setUpdatingJobId] = useState('')

  const validateJob = () => {
    return validateJobValues({
      title,
      description,
      category,
      location: jobLocation,
      salary,
      work_type: workType,
    })
  }

  const loadEmployerProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('employers')
      .select('business_name, mobile, location, business_type')
      .eq('id', userId)
      .maybeSingle()

    if (error || !data) {
      setError('Employer profile not found. Please contact support.')
      return false
    }

    setProfile(data)
    return true
  }

  const loadEmployerJobs = async (userId: string) => {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('employer_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      setError('Unable to load your job postings: ' + error.message)
      return
    }

    const employerJobs = (data || []) as Job[]
    setJobs(employerJobs)

    await loadEmployerApplications(employerJobs)
  }

  const loadEmployerApplications = async (employerJobs: Job[]) => {
    if (employerJobs.length === 0) {
      setApplications([])
      return
    }

    const jobIds = employerJobs.map((job) => job.id)

    const { data, error } = await supabase
      .from('applications')
      .select(
        'id, job_id, worker_name, worker_mobile, worker_location, status, created_at'
      )
      .in('job_id', jobIds)
      .order('created_at', { ascending: false })

    if (error) {
      setError('Unable to load applications: ' + error.message)
      return
    }

    const jobTitleMap = new Map(
      employerJobs.map((job) => [job.id, job.title])
    )

    const formattedApplications: Application[] = (data || []).map(
      (application) => ({
        ...application,
        job_title: jobTitleMap.get(application.job_id) || 'Job',
      })
    )

    setApplications(formattedApplications)
  }

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!/^[0-9]{10}$/.test(mobile.trim())) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }

    if (businessName.trim().length < 2) {
      setError('Business name must contain at least 2 characters.')
      return
    }

    if (location.trim().length < 2) {
      setError('Please enter a valid business location.')
      return
    }

    if (!businessType) {
      setError('Please select your business type.')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            account_type: 'employer',
            business_name: businessName.trim(),
            mobile: mobile.trim(),
            location: location.trim(),
            business_type: businessType,
          },
        },
      })

      if (error) throw error

      if (data.session && data.user) {
        const loaded = await loadEmployerProfile(data.user.id)

        if (loaded) {
          await loadEmployerJobs(data.user.id)
          setMessage('Employer account created successfully!')
        }
      } else {
        setMessage(
          'Registration submitted! Confirm your email, then sign in.'
        )
        setMode('login')
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Registration failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Employer login and administrator permission check
  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    setIsAdmin(false)
    setShowAdminDashboard(false)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) throw error
      if (!data.user) throw new Error('Unable to sign in.')

      const loaded = await loadEmployerProfile(data.user.id)

      if (!loaded) {
        await supabase.auth.signOut()
        setIsAdmin(false)
        setProfile(null)
        return
      }

      // Supabase checks whether this signed-in account is an administrator.
      const { data: adminResult, error: adminError } =
        await supabase.rpc('is_part_timers_admin')

      if (adminError) {
        console.error('Admin permission check failed:', adminError.message)
        setIsAdmin(false)
      } else {
        setIsAdmin(adminResult === true)
      }

      await loadEmployerJobs(data.user.id)

      setMessage('Welcome to your employer dashboard!')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Login failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handlePostJob = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')

    const validationError = validateJob()

    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      const user = userData.user

      if (!user) {
        throw new Error('Please sign in again.')
      }

      const { data, error } = await supabase
        .from('jobs')
        .insert({
          employer_id: user.id,
          title: title.trim(),
          description: description.trim(),
          category,
          location: jobLocation.trim(),
          salary: salary.trim(),
          work_type: workType,
          status: 'published',
        })
        .select()
        .single()

      if (error) throw error

      setJobs((previous) => [data as Job, ...previous])

      setTitle('')
      setDescription('')
      setCategory('')
      setJobLocation('')
      setSalary('')
      setWorkType('Part-time')

      setMessage('Your job has been published successfully!')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to publish job.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleStartEdit = (job: Job) => {
    setError('')
    setMessage('')

    setEditingJobId(job.id)

    setEditForm({
      title: job.title,
      description: job.description,
      category: job.category,
      location: job.location,
      salary: job.salary,
      work_type: job.work_type,
    })
  }

  const handleCancelEdit = () => {
    setEditingJobId('')
    setEditForm(emptyJobForm)
    setError('')
    setMessage('')
  }

  const handleSaveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!editingJobId) {
      setError('No job selected for editing.')
      return
    }

    const validationError = validateJobValues(editForm)

    if (validationError) {
      setError(validationError)
      return
    }

    const currentJob = jobs.find((job) => job.id === editingJobId)

    if (!currentJob) {
      setError('Job not found.')
      return
    }

    setUpdatingJobId(editingJobId)

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      const user = userData.user

      if (!user) {
        throw new Error('Please sign in again.')
      }

      const { data, error } = await supabase
        .from('jobs')
        .update({
          title: editForm.title.trim(),
          description: editForm.description.trim(),
          category: editForm.category,
          location: editForm.location.trim(),
          salary: editForm.salary.trim(),
          work_type: editForm.work_type,
        })
        .eq('id', editingJobId)
        .eq('employer_id', user.id)
        .select('*')
        .single()

      if (error) throw error

      setJobs((previous) =>
        previous.map((job) =>
          job.id === editingJobId ? (data as Job) : job
        )
      )

      setEditingJobId('')
      setEditForm(emptyJobForm)
      setMessage('Job details updated successfully!')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update job details.'
      )
    } finally {
      setUpdatingJobId('')
    }
  }

  const handleCloseJob = async (jobId: string) => {
    setError('')
    setMessage('')

    const job = jobs.find((item) => item.id === jobId)

    if (!job || job.status !== 'published') {
      setError('This job is already closed or unavailable.')
      return
    }

    const confirmed = window.confirm(
      'Are you sure you want to close this job? Workers will no longer see it in public job listings.'
    )

    if (!confirmed) return

    setUpdatingJobId(jobId)

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      const user = userData.user

      if (!user) {
        throw new Error('Please sign in again.')
      }

      const { data, error } = await supabase
        .from('jobs')
        .update({ status: 'closed' })
        .eq('id', jobId)
        .eq('employer_id', user.id)
        .select('id, status')
        .single()

      if (error) throw error

      setJobs((previous) =>
        previous.map((item) =>
          item.id === jobId
            ? { ...item, status: data.status }
            : item
        )
      )

      setMessage('Job closed successfully!')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to close this job.'
      )
    } finally {
      setUpdatingJobId('')
    }
  }

  const handleReopenJob = async (jobId: string) => {
    setError('')
    setMessage('')

    const job = jobs.find((item) => item.id === jobId)

    if (!job || job.status !== 'closed') {
      setError('This job is already published or unavailable.')
      return
    }

    const confirmed = window.confirm(
      'Are you sure you want to reopen this job? Workers will be able to see it in public job listings again.'
    )

    if (!confirmed) return

    setUpdatingJobId(jobId)

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      const user = userData.user

      if (!user) {
        throw new Error('Please sign in again.')
      }

      const { data, error } = await supabase
        .from('jobs')
        .update({ status: 'published' })
        .eq('id', jobId)
        .eq('employer_id', user.id)
        .select('id, status')
        .single()

      if (error) throw error

      setJobs((previous) =>
        previous.map((item) =>
          item.id === jobId
            ? { ...item, status: data.status }
            : item
        )
      )

      setMessage('Job reopened successfully!')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reopen this job.'
      )
    } finally {
      setUpdatingJobId('')
    }
  }

  // Permanently delete a job and remove its applications from the dashboard.
  const handleDeleteJob = async (jobId: string) => {
    setError('')
    setMessage('')

    const job = jobs.find((item) => item.id === jobId)

    if (!job) {
      setError('Job not found.')
      return
    }

    const confirmed = window.confirm(
      'WARNING: Are you sure you want to permanently delete "' +
      job.title +
      '"?\n\nAll applications received for this job will also be permanently deleted, including their tracking records.\n\nThis action cannot be undone.'
    )

    if (!confirmed) return

    setUpdatingJobId(jobId)

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      const user = userData.user

      if (!user) {
        throw new Error('Please sign in again.')
      }

      const { data, error } = await supabase
        .from('jobs')
        .delete()
        .eq('id', jobId)
        .eq('employer_id', user.id)
        .select('id')
        .single()

      if (error) throw error

      setJobs((previous) =>
        previous.filter((item) => item.id !== data.id)
      )

      setApplications((previous) =>
        previous.filter((item) => item.job_id !== data.id)
      )

      if (editingJobId === jobId) {
        setEditingJobId('')
        setEditForm(emptyJobForm)
      }

      setMessage('Job and its associated applications deleted successfully!')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete this job.'
      )
    } finally {
      setUpdatingJobId('')
    }
  }

  const handleApplicationStatus = async (
    applicationId: string,
    newStatus: string
  ) => {
    const allowedStatuses = [
      'pending',
      'reviewed',
      'shortlisted',
      'rejected',
      'accepted',
    ]

    if (!allowedStatuses.includes(newStatus)) {
      setError('Invalid application status.')
      return
    }

    setError('')
    setMessage('')
    setUpdatingApplicationId(applicationId)

    try {
      const { error } = await supabase
        .from('applications')
        .update({ status: newStatus })
        .eq('id', applicationId)

      if (error) throw error

      setApplications((previous) =>
        previous.map((application) =>
          application.id === applicationId
            ? { ...application, status: newStatus }
            : application
        )
      )

      setMessage('Application status updated successfully!')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update application status.'
      )
    } finally {
      setUpdatingApplicationId('')
    }
  }

  const handleLogout = async () => {
    setLoading(true)
    setError('')
    setMessage('')

    const { error } = await supabase.auth.signOut()

    if (error) {
      setError(error.message)
    } else {
      setProfile(null)
      setJobs([])
      setApplications([])
      setEditingJobId('')
      setEditForm(emptyJobForm)
      setPassword('')
      setIsAdmin(false)
      setShowAdminDashboard(false)
      setMessage('You have signed out successfully.')
    }

    setLoading(false)
  }

  const inputStyle = {
    width: '100%',
    padding: '12px',
    border: '1px solid #d1d5db',
    borderRadius: '7px',
    boxSizing: 'border-box' as const,
    fontSize: '15px',
  }

  const buttonStyle = {
    padding: '12px 18px',
    border: 'none',
    borderRadius: '7px',
    background: '#15803d',
    color: '#ffffff',
    cursor: 'pointer',
    fontWeight: 600,
  }

  // Show the admin dashboard only after a successful admin permission check.
  if (showAdminDashboard && isAdmin) {
    return (
      <AdminDashboard
        onBack={() => setShowAdminDashboard(false)}
      />
    )
  }

  return (
    <section
      style={{
        maxWidth: '700px',
        margin: '40px auto',
        padding: '25px',
        borderRadius: '14px',
        background: '#ffffff',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      }}
    >
      <h2>PART-TIMERS Employer Portal</h2>

      <p>Register your business and discover part-time workers.</p>

      {profile ? (
        <>
          <h2>Employer Dashboard</h2>

          <div
            style={{
              padding: '15px',
              background: '#f0fdf4',
              borderRadius: '10px',
              marginBottom: '25px',
            }}
          >
            <p><strong>Business:</strong> {profile.business_name}</p>
            <p><strong>Mobile:</strong> {profile.mobile}</p>
            <p><strong>Location:</strong> {profile.location}</p>
            <p><strong>Business Type:</strong> {profile.business_type}</p>
          </div>

          {/* Admin button is displayed only for verified administrators. */}
          {isAdmin && (
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                padding: '18px',
                marginBottom: '25px',
              }}
            >
              <h3 style={{ color: '#1d4ed8', marginTop: 0 }}>
                PART-TIMERS Administration
              </h3>

              <p>
                Manage workers, employers, jobs and applications.
              </p>

              <button
                type="button"
                style={{
                  ...buttonStyle,
                  background: '#1d4ed8',
                }}
                onClick={() => setShowAdminDashboard(true)}
              >
                Open Admin Dashboard →
              </button>
            </div>
          )}

          <h3>Post a New Job</h3>

          <form
            onSubmit={handlePostJob}
            style={{ display: 'grid', gap: '12px' }}
          >
            <label>Job Title</label>
            <input
              style={inputStyle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Example: Restaurant Cashier"
              required
              minLength={3}
              maxLength={80}
            />

            <label>Job Description</label>
            <textarea
              style={inputStyle}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe responsibilities, requirements and working hours..."
              required
              minLength={30}
              maxLength={3000}
              rows={5}
            />

            <small style={{ color: '#6b7280' }}>
              Minimum 30 characters and 8 words.
              {description.trim().length}/3000 characters
            </small>

            <label>Job Category</label>
            <select
              style={inputStyle}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              <option value="">Select category</option>
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <label>Job Location</label>
            <input
              style={inputStyle}
              value={jobLocation}
              onChange={(e) => setJobLocation(e.target.value)}
              placeholder="City or area"
              required
              minLength={2}
              maxLength={100}
            />

            <label>Salary</label>
            <input
              style={inputStyle}
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              placeholder="Example: ₹10,000–₹15,000/month"
              required
              maxLength={50}
            />

            <label>Work Type</label>
            <select
              style={inputStyle}
              value={workType}
              onChange={(e) => setWorkType(e.target.value)}
              required
            >
              {workTypes.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <button
              type="submit"
              style={{
                ...buttonStyle,
                opacity: loading ? 0.6 : 1,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
              disabled={loading}
            >
              {loading ? 'Publishing...' : 'Publish Job →'}
            </button>
          </form>

          <hr style={{ margin: '30px 0' }} />

          <h3>My Job Postings ({jobs.length})</h3>

          {jobs.length === 0 ? (
            <p>You haven't posted any jobs yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '15px' }}>
              {jobs.map((job) => (
                <div
                  key={job.id}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '10px',
                    padding: '15px',
                  }}
                >
                  {editingJobId === job.id ? (
                    <>
                      <h3>Edit Job Details</h3>

                      <form
                        onSubmit={handleSaveEdit}
                        style={{ display: 'grid', gap: '12px' }}
                      >
                        <label>Job Title</label>
                        <input
                          style={inputStyle}
                          value={editForm.title}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              title: e.target.value,
                            })
                          }
                          required
                          minLength={3}
                          maxLength={80}
                        />

                        <label>Job Description</label>
                        <textarea
                          style={inputStyle}
                          value={editForm.description}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              description: e.target.value,
                            })
                          }
                          required
                          minLength={30}
                          maxLength={3000}
                          rows={5}
                        />

                        <small style={{ color: '#6b7280' }}>
                          Minimum 30 characters and 8 words.
                          {editForm.description.trim().length}/3000 characters
                        </small>

                        <label>Job Category</label>
                        <select
                          style={inputStyle}
                          value={editForm.category}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              category: e.target.value,
                            })
                          }
                          required
                        >
                          {categories.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>

                        <label>Job Location</label>
                        <input
                          style={inputStyle}
                          value={editForm.location}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              location: e.target.value,
                            })
                          }
                          required
                          minLength={2}
                          maxLength={100}
                        />

                        <label>Salary</label>
                        <input
                          style={inputStyle}
                          value={editForm.salary}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              salary: e.target.value,
                            })
                          }
                          required
                          maxLength={50}
                        />

                        <label>Work Type</label>
                        <select
                          style={inputStyle}
                          value={editForm.work_type}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              work_type: e.target.value,
                            })
                          }
                          required
                        >
                          {workTypes.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>

                        <div
                          style={{
                            display: 'flex',
                            gap: '10px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="submit"
                            disabled={updatingJobId === job.id}
                            style={{
                              ...buttonStyle,
                              opacity: updatingJobId === job.id ? 0.6 : 1,
                            }}
                          >
                            {updatingJobId === job.id
                              ? 'Saving Changes...'
                              : 'Save Changes'}
                          </button>

                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            disabled={updatingJobId === job.id}
                            style={{
                              ...buttonStyle,
                              background: '#6b7280',
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </>
                  ) : (
                    <>
                      <h3>{job.title}</h3>
                      <p><strong>Category:</strong> {job.category}</p>
                      <p><strong>Location:</strong> {job.location}</p>
                      <p><strong>Salary:</strong> {job.salary}</p>
                      <p><strong>Work Type:</strong> {job.work_type}</p>
                      <p>{job.description}</p>

                      <div style={{ marginTop: '12px' }}>
                        <p>
                          <strong>Status:</strong>{' '}
                          {job.status.toUpperCase()}
                        </p>

                        <div
                          style={{
                            display: 'flex',
                            gap: '10px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleStartEdit(job)}
                            disabled={!!updatingJobId || !!editingJobId}
                            style={{
                              ...buttonStyle,
                              background: '#2563eb',
                              opacity:
                                updatingJobId || editingJobId ? 0.6 : 1,
                            }}
                          >
                            Edit Job
                          </button>

                          {job.status === 'published' ? (
                            <button
                              type="button"
                              onClick={() => handleCloseJob(job.id)}
                              disabled={!!updatingJobId || !!editingJobId}
                              style={{
                                ...buttonStyle,
                                background: '#dc2626',
                                opacity:
                                  updatingJobId || editingJobId ? 0.6 : 1,
                              }}
                            >
                              {updatingJobId === job.id
                                ? 'Closing Job...'
                                : 'Close Job'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleReopenJob(job.id)}
                              disabled={!!updatingJobId || !!editingJobId}
                              style={{
                                ...buttonStyle,
                                background: '#15803d',
                                opacity:
                                  updatingJobId || editingJobId ? 0.6 : 1,
                              }}
                            >
                              {updatingJobId === job.id
                                ? 'Reopening Job...'
                                : 'Reopen Job'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteJob(job.id)}
                            disabled={!!updatingJobId || !!editingJobId}
                            style={{
                              ...buttonStyle,
                              background: '#991b1b',
                              opacity:
                                updatingJobId || editingJobId ? 0.6 : 1,
                              cursor:
                                updatingJobId || editingJobId
                                  ? 'not-allowed'
                                  : 'pointer',
                            }}
                          >
                            {updatingJobId === job.id
                              ? 'Deleting Job...'
                              : 'Delete Job'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          <hr style={{ margin: '30px 0' }} />

          <h3>Job Applications ({applications.length})</h3>

          {applications.length === 0 ? (
            <p>No applications received yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '15px' }}>
              {applications.map((application) => (
                <div
                  key={application.id}
                  style={{
                    border: '1px solid #d1d5db',
                    borderRadius: '10px',
                    padding: '15px',
                    background: '#fafafa',
                  }}
                >
                  <h3>{application.worker_name}</h3>

                  <p>
                    <strong>Applied for:</strong> {application.job_title}
                  </p>

                  <p>
                    <strong>Mobile:</strong> {application.worker_mobile}
                  </p>

                  <p>
                    <strong>Location:</strong> {application.worker_location}
                  </p>

                  <p>
                    <strong>Applied on:</strong>{' '}
                    {new Date(application.created_at).toLocaleString()}
                  </p>

                  <p>
                    <strong>Current Status:</strong>{' '}
                    {application.status.toUpperCase()}
                  </p>

                  <label>Update Application Status</label>

                  <select
                    style={inputStyle}
                    value={application.status}
                    disabled={updatingApplicationId === application.id}
                    onChange={(e) =>
                      handleApplicationStatus(
                        application.id,
                        e.target.value
                      )
                    }
                  >
                    <option value="pending">Pending</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="rejected">Rejected</option>
                    <option value="accepted">Accepted</option>
                  </select>

                  {updatingApplicationId === application.id && (
                    <p>Updating status...</p>
                  )}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            style={{ ...buttonStyle, marginTop: '25px' }}
            onClick={handleLogout}
            disabled={loading}
          >
            {loading ? 'Please wait...' : 'Logout'}
          </button>
        </>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '10px', margin: '20px 0' }}>
            <button
              type="button"
              style={buttonStyle}
              onClick={() => {
                setMode('register')
                setError('')
                setMessage('')
              }}
            >
              Employer Register
            </button>

            <button
              type="button"
              style={buttonStyle}
              onClick={() => {
                setMode('login')
                setError('')
                setMessage('')
              }}
            >
              Employer Login
            </button>
          </div>

          <form
            onSubmit={mode === 'register' ? handleRegister : handleLogin}
            style={{ display: 'grid', gap: '12px' }}
          >
            {mode === 'register' && (
              <>
                <label>Business Name</label>
                <input
                  style={inputStyle}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Enter business name"
                  required
                  minLength={2}
                  maxLength={100}
                />

                <label>Mobile Number</label>
                <input
                  style={inputStyle}
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  required
                />

                <label>Business Location</label>
                <input
                  style={inputStyle}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or area"
                  required
                  minLength={2}
                  maxLength={100}
                />

                <label>Business Type</label>
                <select
                  style={inputStyle}
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  required
                >
                  <option value="">Select business type</option>
                  <option value="Restaurant">Restaurant</option>
                  <option value="Retail Shop">Retail Shop</option>
                  <option value="Delivery Business">Delivery Business</option>
                  <option value="Office">Office</option>
                  <option value="IT Company">IT Company</option>
                  <option value="Clinic">Clinic</option>
                  <option value="Other">Other</option>
                </select>
              </>
            )}

            <label>Email Address</label>
            <input
              style={inputStyle}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Business email"
              required
            />

            <label>Password</label>
            <input
              style={inputStyle}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
            />

            <button
              type="submit"
              style={buttonStyle}
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : mode === 'register'
                  ? 'Create Employer Account'
                  : 'Sign In'}
            </button>
          </form>
        </>
      )}

      {error && (
        <p
          role="alert"
          style={{
            color: '#b91c1c',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            padding: '12px',
            borderRadius: '7px',
            marginTop: '15px',
          }}
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          style={{
            color: '#15803d',
            background: '#f0fdf4',
            border: '1px solid #bbf7d0',
            padding: '12px',
            borderRadius: '7px',
            marginTop: '15px',
          }}
        >
          {message}
        </p>
      )}
    </section>
  )
}

export default EmployerPortal
