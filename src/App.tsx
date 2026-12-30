
import EmployerPortal from './EmployerPortal'
import AdminDashboard from './AdminDashboard'
import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './supabase'
import './App.css'

type Category = {
  icon: string
  name: string
  jobs: string
}

type Job = {
  id?: string
  title: string
  location: string
  type: string
  salary: string
  description: string
  category?: string
  source?: 'sample' | 'employer'
}

type TrackingResult = {
  job_title: string
  application_status: string
  applied_at: string
}

const categories: Category[] = [
  { icon: '🍽️', name: 'Restaurant', jobs: 'Restaurant jobs' },
  { icon: '🛍️', name: 'Retail Shops', jobs: 'Shop assistant jobs' },
  { icon: '🛵', name: 'Delivery', jobs: 'Delivery opportunities' },
  { icon: '💻', name: 'IT & Remote', jobs: 'Remote opportunities' },
  { icon: '📋', name: 'Data Entry', jobs: 'Office and data jobs' },
  { icon: '🎪', name: 'Event Staff', jobs: 'Event opportunities' },
  { icon: '🏢', name: 'Office Assistant', jobs: 'Office support jobs' },
  { icon: '🏥', name: 'Clinic Support', jobs: 'Clinic support jobs' },
]

const jobData: Record<string, Job[]> = {
  Restaurant: [
    {
      title: 'Restaurant Waiter',
      location: 'Bengaluru',
      type: 'Part-time',
      salary: '₹10,000–₹15,000/month',
      description: 'Serve customers, take orders and maintain customer service.',
      source: 'sample',
    },
    {
      title: 'Kitchen Helper',
      location: 'Kalaburagi',
      type: 'Part-time',
      salary: '₹8,000–₹12,000/month',
      description: 'Assist chefs with food preparation and kitchen cleaning.',
      source: 'sample',
    },
    {
      title: 'Restaurant Cashier',
      location: 'Mysuru',
      type: 'Flexible hours',
      salary: '₹9,000–₹14,000/month',
      description: 'Handle customer billing and daily cash transactions.',
      source: 'sample',
    },
  ],

  'Retail Shops': [
    {
      title: 'Shop Assistant',
      location: 'Bengaluru',
      type: 'Part-time',
      salary: '₹9,000–₹13,000/month',
      description: 'Assist customers and arrange products in the store.',
      source: 'sample',
    },
    {
      title: 'Retail Cashier',
      location: 'Kalaburagi',
      type: 'Flexible hours',
      salary: '₹10,000–₹14,000/month',
      description: 'Manage billing and customer payments.',
      source: 'sample',
    },
  ],

  Delivery: [
    {
      title: 'Delivery Partner',
      location: 'Bengaluru',
      type: 'Flexible hours',
      salary: 'Depends on deliveries',
      description: 'Deliver customer orders within the assigned area.',
      source: 'sample',
    },
  ],

  'IT & Remote': [
    {
      title: 'Remote Customer Support',
      location: 'Work from Home',
      type: 'Part-time',
      salary: '₹10,000–₹15,000/month',
      description: 'Respond to customer queries through chat and email.',
      source: 'sample',
    },
  ],

  'Data Entry': [
    {
      title: 'Data Entry Operator',
      location: 'Bengaluru',
      type: 'Part-time',
      salary: '₹8,000–₹12,000/month',
      description: 'Enter and maintain business information accurately.',
      source: 'sample',
    },
  ],

  'Event Staff': [
    {
      title: 'Event Assistant',
      location: 'Bengaluru',
      type: 'Temporary',
      salary: '₹700–₹1,000/day',
      description: 'Assist with event arrangements and guest management.',
      source: 'sample',
    },
  ],

  'Office Assistant': [
    {
      title: 'Office Support Assistant',
      location: 'Mysuru',
      type: 'Part-time',
      salary: '₹9,000–₹13,000/month',
      description: 'Help with office records, documents and daily tasks.',
      source: 'sample',
    },
  ],

  'Clinic Support': [
    {
      title: 'Clinic Receptionist',
      location: 'Kalaburagi',
      type: 'Part-time',
      salary: '₹9,000–₹13,000/month',
      description: 'Welcome patients and help manage appointments.',
      source: 'sample',
    },
  ],
}

function App() {
  const [showEmployerPortal, setShowEmployerPortal] = useState(false)

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')

  const [employerJobs, setEmployerJobs] = useState<Job[]>([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [jobsError, setJobsError] = useState('')

  const [applicationJob, setApplicationJob] = useState<Job | null>(null)
  const [applicationSubmitted, setApplicationSubmitted] = useState(false)
  const [applicationError, setApplicationError] = useState('')
  const [applicationSubmitting, setApplicationSubmitting] = useState(false)

  const [applicationTrackingId, setApplicationTrackingId] = useState('')
  const [trackingCopied, setTrackingCopied] = useState(false)
  const [trackingIdInput, setTrackingIdInput] = useState('')
  const [trackingLoading, setTrackingLoading] = useState(false)
  const [trackingError, setTrackingError] = useState('')
  const [trackingResult, setTrackingResult] = useState<TrackingResult | null>(null)

  const [registrationSubmitted, setRegistrationSubmitted] = useState(false)
  const [registrationError, setRegistrationError] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const [workerId, setWorkerId] = useState('')
  const [copied, setCopied] = useState(false)

  const [workerProfile, setWorkerProfile] = useState({
    name: '',
    category: '',
    location: '',
    availability: '',
  })

  useEffect(() => {
    let isMounted = true

    const loadEmployerJobs = async () => {
      setJobsLoading(true)
      setJobsError('')

      try {
        const { data, error } = await supabase
          .from('jobs')
          .select(
            'id, title, description, category, location, salary, work_type'
          )
          .eq('status', 'published')
          .order('created_at', { ascending: false })

        if (error) throw error

        const formattedJobs: Job[] = (data || []).map(
  (job: {
    id: string
    title: string
    description: string
    category: string
    location: string
    salary: string
    work_type: string
  }): Job => ({
    id: job.id,
    title: job.title,
    description: job.description,
    category: job.category,
    location: job.location,
    salary: job.salary,
    type: job.work_type,
    source: 'employer',
  })
)

        if (isMounted) {
          setEmployerJobs(formattedJobs)
        }
      } catch (error) {
        console.error('Unable to load employer jobs:', error)

        if (isMounted) {
          setJobsError(
            'Unable to load employer jobs. Please check your internet connection and try again.'
          )
        }
      } finally {
        if (isMounted) setJobsLoading(false)
      }
    }

    loadEmployerJobs()

    return () => {
      isMounted = false
    }
  }, [])

  const selectedJobs: Job[] = selectedCategory
    ? [
        ...(jobData[selectedCategory] || []),
        ...employerJobs.filter(
          (job) => job.category === selectedCategory
        ),
      ]
    : []

  const filteredJobs = selectedJobs.filter((job) => {
    const matchesSearch = job.title
      .toLowerCase()
      .includes(search.toLowerCase().trim())

    const matchesLocation = job.location
      .toLowerCase()
      .includes(location.toLowerCase().trim())

    return matchesSearch && matchesLocation
  })

  const openCategory = (name: string) => {
    setSelectedCategory(name)
    setSearch('')
    setLocation('')
    setApplicationJob(null)
    setApplicationSubmitted(false)
    setApplicationError('')
    setApplicationTrackingId('')
    setTrackingCopied(false)

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goHome = () => {
    setSelectedCategory(null)
    setSearch('')
    setLocation('')
    setApplicationJob(null)
    setApplicationSubmitted(false)
    setApplicationError('')
    setApplicationTrackingId('')
    setTrackingCopied(false)

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openApplication = (job: Job) => {
    if (job.source !== 'employer' || !job.id) return

    setApplicationJob(job)
    setApplicationSubmitted(false)
    setApplicationTrackingId('')
    setTrackingCopied(false)
    setApplicationError('')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleApplication = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()
    setApplicationError('')

    if (!applicationJob?.id || applicationJob.source !== 'employer') {
      const message =
        'Applications are available only for employer-posted jobs.'

      setApplicationError(message)
      window.alert(message)
      return
    }

    const form = event.currentTarget
    const formData = new FormData(form)

    const workerName = String(formData.get('name') || '').trim()
    const workerMobile = String(formData.get('phone') || '').trim()
    const workerLocation = String(formData.get('location') || '').trim()

    if (
      workerName.length < 2 ||
      workerName.length > 100 ||
      !/^[0-9]{10}$/.test(workerMobile) ||
      workerLocation.length < 2 ||
      workerLocation.length > 150
    ) {
      const message = 'Please enter valid application details.'
      setApplicationError(message)
      window.alert(message)
      return
    }

    setApplicationSubmitting(true)

    try {
      const { data, error } = await supabase.rpc(
        'submit_job_application',
        {
          p_job_id: applicationJob.id,
          p_worker_name: workerName,
          p_worker_mobile: workerMobile,
          p_worker_location: workerLocation,
        }
      )

      if (error) throw error

      const generatedTrackingId = data?.[0]?.tracking_id

      if (!generatedTrackingId) {
        throw new Error(
          'The application response did not contain a tracking ID. Please contact support before submitting again.'
        )
      }

      setApplicationTrackingId(generatedTrackingId)
      setTrackingCopied(false)
      setApplicationSubmitted(true)
      form.reset()
    } catch (error) {
      console.error('Application submission error:', error)

      const rpcError = error as {
        code?: string
        message?: string
        details?: string
      }

      const errorText = [
        rpcError.message || '',
        rpcError.details || '',
        rpcError.code || '',
      ].join(' ').toLowerCase()

      const isDuplicateApplication =
        rpcError.code === '23505' ||
        errorText.includes('applications_unique_job_worker') ||
        errorText.includes('duplicate key')

      if (isDuplicateApplication) {
        const message =
          'You have already applied for this job using this mobile number. You can apply for other jobs.'

        setApplicationError(message)
        window.alert(message)
      } else {
        const message =
          'Unable to submit your application. Please try again.'

        setApplicationError(message)
        window.alert(message)
      }
    } finally {
      setApplicationSubmitting(false)
    }
  }

  const copyApplicationTrackingId = async () => {
    try {
      await navigator.clipboard.writeText(applicationTrackingId)
      setTrackingCopied(true)
    } catch {
      setApplicationError(
        'Unable to copy the tracking ID. Please copy it manually.'
      )
    }
  }

  const handleTrackApplication = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()
    setTrackingError('')
    setTrackingResult(null)

    const cleanedTrackingId = trackingIdInput.trim().toUpperCase()

    if (!/^APP-[A-F0-9]{12}$/.test(cleanedTrackingId)) {
      setTrackingError(
        'Please enter a valid tracking ID, for example APP-XXXXXXXXXXXX.'
      )
      return
    }

    setTrackingLoading(true)

    try {
      const { data, error } = await supabase.rpc(
        'track_job_application',
        {
          p_tracking_id: cleanedTrackingId,
        }
      )

      if (error) throw error

      if (!data || data.length === 0) {
        setTrackingError(
          'No application was found. Please check your tracking ID.'
        )
        return
      }

      setTrackingResult(data[0] as TrackingResult)
    } catch (error) {
      console.error('Application tracking error:', error)

      setTrackingError(
        error instanceof Error
          ? error.message
          : 'Unable to check application status. Please try again.'
      )
    } finally {
      setTrackingLoading(false)
    }
  }

  const handleRegistration = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    setRegistrationError('')
    setIsRegistering(true)
    setWorkerId('')
    setCopied(false)

    const form = event.currentTarget
    const formData = new FormData(form)

    const worker = {
      p_full_name: String(formData.get('name') || '').trim(),
      p_mobile: String(formData.get('phone') || '').trim(),
      p_location: String(formData.get('location') || '').trim(),
      p_category: String(formData.get('category') || ''),
      p_availability: String(formData.get('availability') || ''),
    }

    try {
      const { data, error } = await supabase.rpc(
        'register_worker',
        worker
      )

      if (error) {
        setRegistrationError(error.message)
        return
      }

      const generatedId = data?.[0]?.worker_id

      if (!generatedId) {
        setRegistrationError(
          'Registration response did not contain a Worker ID. Please try again.'
        )
        return
      }

      setWorkerId(generatedId)

      setWorkerProfile({
        name: worker.p_full_name,
        category: worker.p_category,
        location: worker.p_location,
        availability: worker.p_availability,
      })

      setRegistrationSubmitted(true)
      form.reset()
    } catch (error) {
      console.error('Worker registration error:', error)

      setRegistrationError(
        'Unable to connect to the database. Please try again.'
      )
    } finally {
      setIsRegistering(false)
    }
  }

  const copyWorkerId = async () => {
    try {
      await navigator.clipboard.writeText(workerId)
      setCopied(true)
      setRegistrationError('')
    } catch {
      setRegistrationError(
        'Unable to copy the Worker ID. Please copy it manually.'
      )
    }
  }

  const downloadWorkerCard = () => {
    window.print()
  }

  const registerAnotherWorker = () => {
    setRegistrationSubmitted(false)
    setRegistrationError('')
    setWorkerId('')
    setCopied(false)

    setWorkerProfile({
      name: '',
      category: '',
      location: '',
      availability: '',
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openEmployerPortal = () => {
    setShowEmployerPortal(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeEmployerPortal = () => {
    setShowEmployerPortal(false)
    goHome()
  }

  return (
    <div className="app" id="home">
      {showEmployerPortal ? (
        <>
          <div style={{ padding: '16px 5%' }}>
            <button
              type="button"
              className="back-button"
              onClick={closeEmployerPortal}
            >
              ← Back to Main Website
            </button>
          </div>

          <EmployerPortal />
        </>
      ) : (
        <>
          <header className="navbar">
            <a href="#home" className="brand" onClick={goHome}>
              <span className="brand-icon">PT</span>
              <span>
                PART<span className="brand-green">-TIMERS</span>
              </span>
            </a>

            <nav>
              <a href="#jobs" onClick={goHome}>Find Jobs</a>
              <a href="#categories" onClick={goHome}>Categories</a>
              <a href="#track-application" onClick={goHome}>
                Track Application
              </a>
              <a href="#how" onClick={goHome}>How It Works</a>
            </nav>

            <div className="nav-actions">
              <button
                type="button"
                className="login-link"
                onClick={openEmployerPortal}
              >
                Employer Portal
              </button>

              <a href="#register" className="nav-button">
                Join Free
              </a>
            </div>
          </header>

          {selectedCategory ? (
            <main className="jobs-page">
              <button className="back-button" onClick={goHome}>
                ← Back to Categories
              </button>

              {applicationJob ? (
                <section className="form-container">
                  <span className="eyebrow">JOB APPLICATION</span>

                  <h1>Apply for {applicationJob.title}</h1>

                  <p>Enter your details to express your interest.</p>

                  {applicationSubmitted ? (
                    <div className="success-message">
                      <h2>Application submitted successfully!</h2>

                      <p>
                        Your application has been saved successfully.
                        The employer can now review your application.
                      </p>

                      <div
                        style={{
                          margin: '24px 0',
                          padding: '20px',
                          border: '2px dashed #16a34a',
                          borderRadius: '12px',
                          background: '#f0fdf4',
                        }}
                      >
                        <p style={{ fontWeight: 600, marginBottom: '8px' }}>
                          YOUR APPLICATION TRACKING ID
                        </p>

                        <h2
                          style={{
                            fontSize: 'clamp(20px, 4vw, 28px)',
                            letterSpacing: '1px',
                            overflowWrap: 'anywhere',
                            color: '#166534',
                          }}
                        >
                          {applicationTrackingId}
                        </h2>

                        <button
                          type="button"
                          className="primary-button"
                          onClick={copyApplicationTrackingId}
                        >
                          {trackingCopied
                            ? '✓ Tracking ID Copied'
                            : 'Copy Tracking ID'}
                        </button>

                        <p style={{ marginTop: '12px', fontSize: '14px' }}>
                          Save this ID. You will need it to check your
                          application status later.
                        </p>
                      </div>

                      <button
                        className="secondary-button"
                        onClick={() => {
                          setSelectedCategory(null)
                          setApplicationJob(null)
                          setApplicationSubmitted(false)
                          setTrackingIdInput(applicationTrackingId)
                          setTrackingResult(null)
                          setTrackingError('')

                          window.setTimeout(() => {
                            document
                              .getElementById('track-application')
                              ?.scrollIntoView({ behavior: 'smooth' })
                          }, 100)
                        }}
                      >
                        Track This Application →
                      </button>

                      <button
                        className="primary-button"
                        onClick={goHome}
                        style={{ marginTop: '12px' }}
                      >
                        Back to Home
                      </button>
                    </div>
                  ) : (
                    <form className="worker-form" onSubmit={handleApplication}>
                      <label htmlFor="application-name">Full Name</label>

                      <input
                        id="application-name"
                        name="name"
                        type="text"
                        placeholder="Your full name"
                        minLength={2}
                        maxLength={100}
                        required
                      />

                      <label htmlFor="application-phone">Mobile Number</label>

                      <input
                        id="application-phone"
                        name="phone"
                        type="tel"
                        placeholder="10-digit mobile number"
                        pattern="[0-9]{10}"
                        maxLength={10}
                        required
                      />

                      <label htmlFor="application-location">Location</label>

                      <input
                        id="application-location"
                        name="location"
                        type="text"
                        placeholder="Your city or area"
                        minLength={2}
                        maxLength={150}
                        required
                      />

                      <label htmlFor="application-job">Job Applied For</label>

                      <input
                        id="application-job"
                        value={applicationJob.title}
                        readOnly
                      />

                      {applicationError && (
                        <p className="error-message" role="alert">
                          {applicationError}
                        </p>
                      )}

                      <button
                        className="primary-button"
                        type="submit"
                        disabled={applicationSubmitting}
                      >
                        {applicationSubmitting
                          ? 'Submitting Application...'
                          : 'Submit Application →'}
                      </button>

                      <button
                        type="button"
                        className="back-button"
                        disabled={applicationSubmitting}
                        onClick={() => {
                          setApplicationJob(null)
                          setApplicationError('')
                          setApplicationTrackingId('')
                          setTrackingCopied(false)
                        }}
                      >
                        Cancel
                      </button>
                    </form>
                  )}
                </section>
              ) : (
                <>
                  <div className="jobs-heading">
                    <span className="eyebrow">EXPLORE OPPORTUNITIES</span>

                    <h1>
                      {categories.find(
                        (category) => category.name === selectedCategory
                      )?.icon}{' '}
                      {selectedCategory} Jobs
                    </h1>

                    <p>
                      Discover flexible work opportunities in this category.
                    </p>
                  </div>

                  <div className="job-search">
                    <input
                      type="text"
                      placeholder="Search job title..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />

                    <input
                      type="text"
                      placeholder="Enter location..."
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                    />
                  </div>

                  <p className="results-count">
                    {jobsLoading
                      ? 'Loading jobs...'
                      : `${filteredJobs.length} job(s) found`}
                  </p>

                  {jobsError && (
                    <p className="error-message" role="alert">
                      {jobsError}
                    </p>
                  )}

                  <div className="job-grid">
                    {filteredJobs.length > 0 ? (
                      filteredJobs.map((job, index) => (
                        <div
                          className="job-card"
                          key={job.id || `${job.title}-${index}`}
                        >
                          <span className="job-type">
                            {job.source === 'employer'
                              ? 'Employer Posted'
                              : 'Demo Listing'}
                          </span>

                          <h2>{job.title}</h2>

                          <p className="job-location">
                            📍 {job.location}
                          </p>

                          <p className="job-salary">
                            💰 {job.salary}
                          </p>

                          <p>Work Type: {job.type}</p>

                          <p className="job-description">
                            {job.description}
                          </p>

                          {job.source === 'employer' ? (
                            <button
                              className="apply-button"
                              onClick={() => openApplication(job)}
                            >
                              Apply Now →
                            </button>
                          ) : (
                            <button
                              className="apply-button"
                              disabled
                              title="This is a demonstration listing, not an active vacancy."
                            >
                              Demo Listing
                            </button>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="no-jobs">
                        <h2>
                          {jobsLoading
                            ? 'Loading opportunities...'
                            : 'No matching jobs found'}
                        </h2>

                        <p>
                          {jobsLoading
                            ? 'Please wait while we load available jobs.'
                            : 'Try another job title or location.'}
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </main>
          ) : (
            <main>
              <section className="hero" id="jobs">
                <div className="hero-content">
                  <span className="eyebrow">
                    YOUR TIME. YOUR SKILLS. YOUR OPPORTUNITY.
                  </span>

                  <h1>
                    Find Work That
                    <br />
                    <span>Fits Your Life.</span>
                  </h1>

                  <p>
                    Discover flexible part-time opportunities around you.
                    Work when you are available, earn on your schedule.
                  </p>

                  <div className="hero-buttons">
                    <a href="#categories" className="primary-button">
                      Explore Jobs →
                    </a>

                    <a href="#register" className="secondary-button">
                      Register as Worker
                    </a>
                  </div>

                  <div className="hero-note">
                    ✓ Free registration &nbsp;
                    ✓ Flexible hours &nbsp;
                    ✓ Opportunities across India
                  </div>
                </div>

                <div className="hero-card">
                  <div className="card-top">
                    <span>YOUR NEXT OPPORTUNITY</span>
                    <span className="online-dot">● Available</span>
                  </div>

                  <div className="person-icon">👩‍💻</div>

                  <h3>Your skills deserve an opportunity.</h3>

                  <p>
                    Create your worker profile and share your availability
                    with employers.
                  </p>

                  <div className="profile-tags">
                    <span>Flexible hours</span>
                    <span>Free profile</span>
                  </div>

                  <a href="#register" className="card-link">
                    Create your profile →
                  </a>
                </div>
              </section>

              <section className="stats">
                <div>
                  <strong>01</strong>
                  <span>Register for free</span>
                </div>

                <div>
                  <strong>02</strong>
                  <span>Select your skills</span>
                </div>

                <div>
                  <strong>03</strong>
                  <span>Set your availability</span>
                </div>

                <div>
                  <strong>04</strong>
                  <span>Connect with employers</span>
                </div>
              </section>

              <section className="register-section" id="track-application">
                <div className="register-content">
                  <span className="eyebrow">APPLICATION UPDATES</span>

                  <h2>Track Your Job Application</h2>

                  <p>
                    Enter the tracking ID you received after submitting
                    your job application.
                  </p>

                  <form
                    className="worker-form"
                    onSubmit={handleTrackApplication}
                  >
                    <label htmlFor="tracking-id">
                      Application Tracking ID
                    </label>

                    <input
                      id="tracking-id"
                      type="text"
                      placeholder="Example: APP-XXXXXXXXXXXX"
                      value={trackingIdInput}
                      onChange={(event) => {
                        setTrackingIdInput(event.target.value.toUpperCase())
                        setTrackingError('')
                        setTrackingResult(null)
                      }}
                      maxLength={16}
                      required
                    />

                    {trackingError && (
                      <p className="error-message" role="alert">
                        {trackingError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="primary-button"
                      disabled={trackingLoading}
                    >
                      {trackingLoading
                        ? 'Checking Application...'
                        : 'Track Application →'}
                    </button>
                  </form>

                  {trackingResult && (
                    <div className="success-message">
                      <h2>Application Details</h2>

                      <div
                        style={{
                          padding: '18px',
                          marginTop: '16px',
                          border: '1px solid #d1d5db',
                          borderRadius: '12px',
                          background: '#ffffff',
                          textAlign: 'left',
                        }}
                      >
                        <p>
                          <strong>Job Title:</strong>{' '}
                          {trackingResult.job_title}
                        </p>

                        <p style={{ marginTop: '12px' }}>
                          <strong>Application Status:</strong>{' '}
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '5px 10px',
                              borderRadius: '6px',
                              background:
                                trackingResult.application_status === 'accepted'
                                  ? '#dcfce7'
                                  : trackingResult.application_status === 'rejected'
                                    ? '#fee2e2'
                                    : '#fef3c7',
                              color:
                                trackingResult.application_status === 'accepted'
                                  ? '#166534'
                                  : trackingResult.application_status === 'rejected'
                                    ? '#991b1b'
                                    : '#92400e',
                              fontWeight: 700,
                            }}
                          >
                            {trackingResult.application_status.toUpperCase()}
                          </span>
                        </p>

                        <p style={{ marginTop: '12px' }}>
                          <strong>Applied On:</strong>{' '}
                          {new Date(
                            trackingResult.applied_at
                          ).toLocaleString()}
                        </p>
                      </div>

                      <p style={{ marginTop: '14px' }}>
                        Your application status is based on the latest
                        update made by the employer.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <section className="categories section" id="categories">
                <div className="section-heading">
                  <span className="eyebrow">EXPLORE OPPORTUNITIES</span>

                  <h2>Find Work in Your Category</h2>

                  <p>
                    Choose the type of work that matches your skills and interests.
                  </p>
                </div>

                <div className="category-grid">
                  {categories.map((category) => (
                    <button
                      className="category-card"
                      key={category.name}
                      onClick={() => openCategory(category.name)}
                    >
                      <span className="category-icon">
                        {category.icon}
                      </span>

                      <h3>{category.name}</h3>

                      <p>{category.jobs}</p>

                      <span className="category-arrow">→</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="register-section" id="register">
                <div className="register-content">
                  <span className="eyebrow">START YOUR JOURNEY</span>

                  <h2>Create Your Worker Profile</h2>

                  <p>
                    Join Part-Timers for free and discover flexible work opportunities.
                  </p>

                  {registrationSubmitted ? (
                    <div className="success-message">
                      <h2>Registration submitted!</h2>

                      <p>
                        Your worker registration has been saved successfully!
                      </p>

                      <div className="worker-id-card" id="worker-id-card">
                        <div className="id-card-header">
                          <div className="id-card-brand">
                            <span className="id-card-logo">PT</span>

                            <div>
                              <h2>PART-TIMERS</h2>
                              <span>Your work. Your opportunity.</span>
                            </div>
                          </div>

                          <span className="registered-label">
                            REGISTERED
                          </span>
                        </div>

                        <div className="id-card-body">
                          <h3>WORKER ID CARD</h3>

                          <div className="worker-avatar">👤</div>

                          <h2 className="worker-id-number">
                            {workerId}
                          </h2>

                          <div className="worker-details">
                            <p>
                              <strong>Worker Name</strong>
                              <span>{workerProfile.name}</span>
                            </p>

                            <p>
                              <strong>Job Category</strong>
                              <span>{workerProfile.category}</span>
                            </p>

                            <p>
                              <strong>Location</strong>
                              <span>{workerProfile.location}</span>
                            </p>

                            <p>
                              <strong>Availability</strong>
                              <span>{workerProfile.availability}</span>
                            </p>
                          </div>
                        </div>

                        <div className="id-card-footer">
                          <span>
                            Your time. Your skills. Your opportunity.
                          </span>

                          <span>PART-TIMERS</span>
                        </div>
                      </div>

                      <div className="id-card-actions">
                        <button
                          type="button"
                          className="primary-button"
                          onClick={copyWorkerId}
                        >
                          {copied
                            ? '✓ Worker ID Copied'
                            : 'Copy Worker ID'}
                        </button>

                        <button
                          type="button"
                          className="secondary-button"
                          onClick={downloadWorkerCard}
                        >
                          Download ID Card / Save as PDF
                        </button>
                      </div>

                      {registrationError && (
                        <p className="error-message" role="alert">
                          {registrationError}
                        </p>
                      )}

                      <p className="id-card-note">
                        This is a Part-Timers registration card,
                        not a government-issued identity document.
                      </p>

                      <button
                        type="button"
                        className="primary-button"
                        onClick={registerAnotherWorker}
                      >
                        Register Another Worker
                      </button>
                    </div>
                  ) : (
                    <form
                      className="worker-form"
                      onSubmit={handleRegistration}
                    >
                      <label htmlFor="worker-name">Full Name</label>

                      <input
                        id="worker-name"
                        name="name"
                        type="text"
                        placeholder="Enter your full name"
                        minLength={2}
                        maxLength={100}
                        required
                      />

                      <label htmlFor="worker-phone">Mobile Number</label>

                      <input
                        id="worker-phone"
                        name="phone"
                        type="tel"
                        placeholder="10-digit mobile number"
                        pattern="[0-9]{10}"
                        maxLength={10}
                        required
                      />

                      <label htmlFor="worker-location">Your Location</label>

                      <input
                        id="worker-location"
                        name="location"
                        type="text"
                        placeholder="Enter your city or area"
                        minLength={2}
                        maxLength={150}
                        required
                      />

                      <label htmlFor="worker-category">Job Category</label>

                      <select
                        id="worker-category"
                        name="category"
                        defaultValue=""
                        required
                      >
                        <option value="" disabled>
                          Select a category
                        </option>

                        {categories.map((category) => (
                          <option
                            key={category.name}
                            value={category.name}
                          >
                            {category.name}
                          </option>
                        ))}
                      </select>

                      <label htmlFor="worker-availability">
                        Availability
                      </label>

                      <select
                        id="worker-availability"
                        name="availability"
                        defaultValue=""
                        required
                      >
                        <option value="" disabled>
                          Select availability
                        </option>

                        <option value="Morning">Morning</option>
                        <option value="Afternoon">Afternoon</option>
                        <option value="Evening">Evening</option>
                        <option value="Night">Night</option>
                        <option value="Flexible">Flexible</option>
                      </select>

                      {registrationError && (
                        <p className="error-message" role="alert">
                          {registrationError}
                        </p>
                      )}

                      <button
                        type="submit"
                        className="primary-button"
                        disabled={isRegistering}
                      >
                        {isRegistering
                          ? 'Registering...'
                          : 'Register Free →'}
                      </button>
                    </form>
                  )}
                </div>
              </section>

              <section className="how-section section" id="how">
                <div className="section-heading">
                  <span className="eyebrow">SIMPLE PROCESS</span>

                  <h2>How Part-Timers Works</h2>
                </div>

                <div className="steps">
                  <div>
                    <span>1</span>
                    <h3>Create Profile</h3>
                    <p>Register with your basic details.</p>
                  </div>

                  <div>
                    <span>2</span>
                    <h3>Select Availability</h3>
                    <p>Choose your preferred days and hours.</p>
                  </div>

                  <div>
                    <span>3</span>
                    <h3>Connect & Work</h3>
                    <p>
                      Discover opportunities and connect with employers.
                    </p>
                  </div>
                </div>
              </section>
            </main>
          )}

          <footer>
            <a href="#home" className="brand" onClick={goHome}>
              <span className="brand-icon">PT</span>

              <span>
                PART<span className="brand-green">-TIMERS</span>
              </span>
            </a>

            <p>Your time. Your skills. Your opportunity.</p>

            <span>© 2026 Part-Timers. All rights reserved.</span>
          </footer>
        </>
      )}
    </div>
  )
}

export default App
