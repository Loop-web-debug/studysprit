import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  getDaysSince,
  getSessionValidationError,
  getWeakestSubjects,
} from './studyUtils'
import './App.css'

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M7.5 11.5c5.7-2 11.1-.7 16.5 3.5v23c-5.4-4.2-10.8-5.5-16.5-3.5v-23Z" />
      <path d="M40.5 11.5c-5.7-2-11.1-.7-16.5 3.5v23c5.4-4.2 10.8-5.5 16.5-3.5v-23Z" />
      <path d="M24 15v23" />
    </svg>
  )
}

const studySubjects = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Science',
  'Computer Science',
  'English',
  'Hindi',
  'History',
  'Geography',
  'Economics',
  'Political Science',
  'Other',
]

function loadGoal(key, legacyDefault) {
  const savedGoal = localStorage.getItem(key)
  if (savedGoal === null) return null

  const goal = Number(savedGoal)
  if (!Number.isFinite(goal) || goal <= 0) return null

  const goalsConfigured = localStorage.getItem('studysprint-goals-configured') === 'true'
  return !goalsConfigured && goal === legacyDefault ? null : goal
}

function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [activePage, setActivePage] = useState('dashboard')
  const [timerMinutes, setTimerMinutes] = useState(25)
  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerEndsAt, setTimerEndsAt] = useState(null)
  const [timerFinished, setTimerFinished] = useState(false)
  const [focusSubject, setFocusSubject] = useState('')
  const [loggingFocusSession, setLoggingFocusSession] = useState(false)


  const [searchTerm, setSearchTerm] = useState('')
  const [filterSubject, setFilterSubject] = useState('all')
  const [filterStartDate, setFilterStartDate] = useState('')
  const [filterEndDate, setFilterEndDate] = useState('')

  useEffect(() => {
    const splashTimer = window.setTimeout(() => setShowSplash(false), 1700)
    return () => window.clearTimeout(splashTimer)
  }, [])

  useEffect(() => {
    if (!timerRunning || timerEndsAt === null) return undefined

    const intervalId = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((timerEndsAt - Date.now()) / 1000)
      )

      setSecondsRemaining(remaining)
      if (remaining === 0) {
        setTimerRunning(false)
        setTimerEndsAt(null)
        setTimerFinished(true)
      }
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [timerRunning, timerEndsAt])

const [dailyGoal, setDailyGoal] = useState(() =>
  loadGoal('studysprint-daily-goal', 120)
)

const [weeklyGoal, setWeeklyGoal] = useState(() =>
  loadGoal('studysprint-weekly-goal', 1200)
)

const [draftDailyGoal, setDraftDailyGoal] = useState(dailyGoal ?? '')
const [draftWeeklyGoal, setDraftWeeklyGoal] = useState(weeklyGoal ?? '')
const [showGoalConfirm, setShowGoalConfirm] = useState(false)
const [goalError, setGoalError] = useState('')

  const [sessions, setSessions] = useState(() => {
  try {
    const savedSessions = localStorage.getItem('studysprint-sessions')
    return savedSessions ? JSON.parse(savedSessions) : []
  } catch (error) {
    console.error('Could not load saved sessions:', error)
    return []
  }
})

  const [formData, setFormData] = useState({
  subject: '',
  date: new Date().toLocaleDateString('en-CA'),
  duration: '',
  topic: '',
  notes: '',
  confidence: '3',
})

 useEffect(() => {
  localStorage.setItem('studysprint-sessions', JSON.stringify(sessions))
}, [sessions])


useEffect(() => {
  if (dailyGoal === null) {
    localStorage.removeItem('studysprint-daily-goal')
  } else {
    localStorage.setItem('studysprint-daily-goal', dailyGoal)
  }
}, [dailyGoal])

useEffect(() => {
  if (weeklyGoal === null) {
    localStorage.removeItem('studysprint-weekly-goal')
  } else {
    localStorage.setItem('studysprint-weekly-goal', weeklyGoal)
  }
}, [weeklyGoal])

  
function getLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const today = getLocalDateString(new Date())


const sevenDaysAgoDate = new Date()
sevenDaysAgoDate.setDate(sevenDaysAgoDate.getDate() - 6)

const sevenDaysAgo = getLocalDateString(sevenDaysAgoDate)

const weeklyMinutes = sessions
  .filter(session => session.date >= sevenDaysAgo && session.date <= today)
  .reduce((total, session) => total + Number(session.duration), 0)

const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
  const date = new Date()
  date.setDate(date.getDate() - (6 - index))
  const dateKey = getLocalDateString(date)
  const minutes = sessions
    .filter(session => session.date === dateKey)
    .reduce((total, session) => total + Number(session.duration), 0)

  return {
    dateKey,
    label: date.toLocaleDateString('en-US', { weekday: 'short' }),
    minutes
  }
})

const goalChartScale = Math.max(
  dailyGoal ?? 0,
  ...lastSevenDays.map(day => day.minutes),
  60
)


const todayMinutes = sessions
  .filter(session => session.date === today)
  .reduce((total, session) => total + Number(session.duration), 0)

const uniqueStudyDates = [...new Set(
  sessions.map(session => session.date).filter(Boolean)
)].sort()

function dateFromKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

const longestStreak = (() => {
  if (uniqueStudyDates.length === 0) return 0

  let longest = 1
  let running = 1

  for (let index = 1; index < uniqueStudyDates.length; index += 1) {
    const differenceInDays =
      (dateFromKey(uniqueStudyDates[index]) - dateFromKey(uniqueStudyDates[index - 1])) /
      (1000 * 60 * 60 * 24)

    if (differenceInDays === 1) {
      running += 1
      longest = Math.max(longest, running)
    } else {
      running = 1
    }
  }

  return longest
})()

const currentStreak = (() => {
  if (uniqueStudyDates.length === 0) return 0

  const studyDateSet = new Set(uniqueStudyDates)
  const todayDate = dateFromKey(today)
  const latestStudyDate = dateFromKey(uniqueStudyDates[uniqueStudyDates.length - 1])
  const latestDifference =
    (todayDate - latestStudyDate) / (1000 * 60 * 60 * 24)

  if (latestDifference > 1) return 0

  let streak = 0
  let checkDate = latestStudyDate

  while (studyDateSet.has(
    new Date(checkDate).toISOString().slice(0, 10)
  )) {
    streak += 1
    checkDate -= 1000 * 60 * 60 * 24
  }

  return streak
})()

const dailyProgress = Math.min(
  dailyGoal === null ? 0 : Math.round((todayMinutes / dailyGoal) * 100),
  100
)

const weeklyProgress = Math.min(
  weeklyGoal === null ? 0 : Math.round((weeklyMinutes / weeklyGoal) * 100),
  100
)

const dailyRemaining = dailyGoal === null
  ? null
  : Math.max(dailyGoal - todayMinutes, 0)

const weeklyRemaining = weeklyGoal === null
  ? null
  : Math.max(weeklyGoal - weeklyMinutes, 0)


const activeSubjects = new Set(sessions.map(session => session.subject)).size

const weakestSubjects = getWeakestSubjects(sessions)
const lowestConfidence = weakestSubjects[0]?.confidence ?? null


// SMART ALERT 1: Subjects needing revision

const subjectRevisionAlerts = [...new Set(
  sessions.map(session => session.subject)
)].map(subject => {
  const subjectSessions = sessions.filter(
    session => session.subject === subject
  )

  const lastStudiedDate = subjectSessions
    .map(session => session.date)
    .sort()
    .reverse()[0]

  const [year, month, day] = lastStudiedDate.split('-').map(Number)

  const lastDate = Date.UTC(year, month - 1, day)

  const [todayYear, todayMonth, todayDay] = today.split('-').map(Number)

  const todayDate = Date.UTC(todayYear, todayMonth - 1, todayDay)

  const daysSince = Math.floor(
    (todayDate - lastDate) / (1000 * 60 * 60 * 24)
  )

  return {
    subject,
    daysSince
  }
}).filter(item => item.subject !== 'Science' && item.daysSince >= 3)

const filteredSessions = [...sessions]
  .sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)))
  .filter(session => {
  const matchesSearch =
    session.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (session.topic || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (session.notes || '').toLowerCase().includes(searchTerm.toLowerCase())

  const matchesSubject =
    filterSubject === 'all' || session.subject === filterSubject

  const matchesDate =
    (!filterStartDate || session.date >= filterStartDate) &&
    (!filterEndDate || session.date <= filterEndDate)

  return matchesSearch && matchesSubject && matchesDate
})

const scienceSessions = sessions.filter(session => session.subject === 'Science')
const lastScienceSession = scienceSessions
  .map(session => session.date)
  .sort()
  .reverse()[0]

let scienceDaysSince = null
if (lastScienceSession) {
  scienceDaysSince = getDaysSince(lastScienceSession, today)
}

const hasRevisionAlerts =
  subjectRevisionAlerts.length > 0 ||
  (scienceDaysSince !== null && scienceDaysSince >= 3)

const subjectStudyMinutes = [...new Set(sessions.map(session => session.subject))]
  .map(subject => ({
    subject,
    minutes: sessions
      .filter(session => session.subject === subject)
      .reduce((total, session) => total + Number(session.duration), 0)
  }))
  .sort((a, b) => b.minutes - a.minutes)

const formatDuration = (minutes) => {
  const safeMinutes = Math.max(0, Number(minutes) || 0)
  const hours = Math.floor(safeMinutes / 60)
  const remainingMinutes = safeMinutes % 60

  if (hours === 0) return `${remainingMinutes} minute${remainingMinutes === 1 ? '' : 's'}`
  if (remainingMinutes === 0) return `${hours} hour${hours === 1 ? '' : 's'}`
  return `${hours} hour${hours === 1 ? '' : 's'} and ${remainingMinutes} minutes`
}

const timerDisplay = `${String(Math.floor(secondsRemaining / 60)).padStart(2, '0')}:${String(secondsRemaining % 60).padStart(2, '0')}`
const timerProgress = Math.max(
  0,
  Math.min(100, ((timerMinutes * 60 - secondsRemaining) / (timerMinutes * 60)) * 100)
)

const studyDaysThisWeek = lastSevenDays.filter(day => day.minutes > 0).length
const coachSuggestions = []

if (sessions.length === 0) {
  coachSuggestions.push({
    icon: '🌱',
    title: 'Start with one small win',
    message: 'Log your first study session and I can tailor suggestions to your subjects, confidence, and goals.'
  })
} else {
  const focusSubject = weakestSubjects[0]
  const recentFocusSession = focusSubject
    ? sessions
        .filter(session => session.subject === focusSubject.subject)
        .sort((a, b) => b.date.localeCompare(a.date))[0]
    : null

  if (focusSubject) {
    coachSuggestions.push({
      icon: '📚',
      title: focusSubject.confidence <= 3
        ? `Give ${focusSubject.subject} some extra focus`
        : `Keep building confidence in ${focusSubject.subject}`,
      message: `Your lowest recorded confidence is ${focusSubject.confidence} / 5.${recentFocusSession?.topic ? ` Try a short review of ${recentFocusSession.topic}.` : ' Try a short review and check what you can recall without notes.'}`
    })
  }

  coachSuggestions.push(weeklyGoal === null
    ? {
        icon: '🎯',
        title: 'Choose a weekly study goal',
        message: 'Set a weekly target that feels realistic for your schedule, then I can help you track your progress.'
      }
    : weeklyRemaining > 0
      ? {
        icon: '🎯',
        title: 'A manageable step toward your weekly goal',
        message: `You have ${formatDuration(weeklyRemaining)} left. A focused ${Math.min(30, weeklyRemaining)}-minute session is a good next step.`
      }
      : {
        icon: '🏆',
        title: 'Weekly goal reached',
        message: 'You have met this week’s study target. Keep your momentum with a quick review of a topic you found challenging.'
      })

  coachSuggestions.push(studyDaysThisWeek < 4
    ? {
        icon: '🗓️',
        title: 'Build a steady study rhythm',
        message: `You have studied on ${studyDaysThisWeek} of the last 7 days. Try planning one short session on your next available day.`
      }
    : {
        icon: '✨',
        title: 'Consistency is paying off',
        message: `You have studied on ${studyDaysThisWeek} of the last 7 days. Keep sessions balanced with breaks so the routine stays sustainable.`
      })
}



  function handleChange(event) {
    const { name, value } = event.target
    setFormData({ ...formData, [name]: value })
  }

  function handleSubmit(event) {
    event.preventDefault()

    const validationError = getSessionValidationError(formData, today)
    if (validationError) {
      setError(validationError)
      return
    }

    if (editingId !== null) {
  setSessions(previousSessions =>
    previousSessions.map(session =>
      session.id === editingId
        ? { ...session, ...formData }
        : session
    )
  )
} else {
  const newSession = {
    id: Date.now(),
    ...formData,
  }

  setSessions(previousSessions => [newSession, ...previousSessions])
}

    setFormData({
      subject: '',
      date: today,
      duration: '',
      topic: '',
      notes: '',
      confidence: '3',
    })
    setError('')
    setEditingId(null)
    setShowForm(false)
    if (loggingFocusSession) {
      setLoggingFocusSession(false)
      setTimerFinished(false)
      setSecondsRemaining(timerMinutes * 60)
    }
  }

  function handleEdit(session) {
  setFormData({
    subject: session.subject,
    date: session.date,
    duration: session.duration,
    confidence: String(session.confidence ?? 3),
    topic: session.topic,
    notes: session.notes || '',
    })

  setEditingId(session.id)
  setError('')
  setShowForm(true)
}

function handleDelete(id) {
  const confirmed = window.confirm(
    'Are you sure you want to delete this study session?'
  )

  if (confirmed) {
    setSessions(previousSessions =>
      previousSessions.filter(session => session.id !== id)
    )
  }
}

function openAddSessionForm() {
  setEditingId(null)
  setError('')
  setFormData({
    subject: '',
    date: today,
    duration: '',
    topic: '',
    notes: '',
    confidence: '3',
  })
  setShowForm(true)
}

function closeSessionForm() {
  setEditingId(null)
  setError('')
  setLoggingFocusSession(false)
  setShowForm(false)
}

function startFocusTimer() {
  if (!focusSubject || secondsRemaining <= 0) return
  setTimerEndsAt(Date.now() + secondsRemaining * 1000)
  setTimerRunning(true)
}

function pauseFocusTimer() {
  if (timerEndsAt !== null) {
    setSecondsRemaining(
      Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000))
    )
  }
  setTimerEndsAt(null)
  setTimerRunning(false)
}

function resetFocusTimer() {
  setTimerEndsAt(null)
  setTimerRunning(false)
  setTimerFinished(false)
  setSecondsRemaining(timerMinutes * 60)
}

function changeFocusDuration(event) {
  const minutes = Number(event.target.value)
  setTimerMinutes(minutes)
  setSecondsRemaining(minutes * 60)
  setTimerFinished(false)
}

function openFocusSessionForm() {
  setFormData({
    subject: focusSubject,
    date: today,
    duration: String(timerMinutes),
    topic: 'Focused study session',
    notes: 'Completed with the StudySprint focus timer.',
    confidence: '3',
  })
  setEditingId(null)
  setError('')
  setLoggingFocusSession(true)
  setShowForm(true)
}

function requestGoalSave() {
  const isValidGoal = (value, max) =>
    value === '' ||
    (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= max)

  if (draftDailyGoal === '' && draftWeeklyGoal === '') {
    setGoalError('Enter a daily or weekly target before saving.')
    return
  }

  if (!isValidGoal(draftDailyGoal, 1440) || !isValidGoal(draftWeeklyGoal, 10080)) {
    setGoalError('Daily target must be 1–1440 minutes and weekly target 1–10080 minutes.')
    return
  }

  setGoalError('')
  setShowGoalConfirm(true)
}

  return (
    <>
    {showSplash && (
      <div className="splash-screen" aria-hidden="true">
        <div className="splash-content">
          <div className="splash-mark-wrap">
            <BrandMark />
          </div>
          <p className="splash-eyebrow">YOUR PERSONAL STUDY SPACE</p>
          <h1 className="splash-title">StudySprint<span>.</span></h1>
          <p className="splash-tagline">Small steps. Stronger learning.</p>
          <div className="splash-progress" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    )}
    <div className="app">
      
<aside className="sidebar">
  <h2><BrandMark /><span className="brand-name">StudySprint<span>.</span></span></h2>
  <p className="menu-label">MENU</p>

  <button
    className={activePage === 'dashboard' ? 'active' : ''}
    onClick={() => setActivePage('dashboard')}
  >
    ▦ &nbsp; Dashboard
  </button>

  <button
    className={activePage === 'subjects' ? 'active' : ''}
    onClick={() => setActivePage('subjects')}
  >
    📚 &nbsp; My Subjects
  </button>

  <button
    className={activePage === 'sessions' ? 'active' : ''}
    onClick={() => setActivePage('sessions')}
  >
    ⏱️ &nbsp; Study Sessions
  </button>

  <button
    className={activePage === 'goals' ? 'active' : ''}
    onClick={() => setActivePage('goals')}
  >
    🎯 &nbsp; Goals
  </button>

  <button
    className={activePage === 'analytics' ? 'active' : ''}
    onClick={() => setActivePage('analytics')}
  >
    📊 &nbsp; Analytics
  </button>
</aside>


      <main className="main">

        {activePage === 'dashboard' && (
          <>
        <header>
          <div>
            <p className="greeting">YOUR LEARNING SPACE</p>
            <h1>Good day! 👋</h1>
            <p className="subtext">Ready to make today count?</p>
          </div>
          <div className="avatar">S</div>
        </header>

        <section className="welcome">
          <div>
            <p>YOUR DAILY MOTIVATION</p>
            <h2>Small steps. Big results.</h2>
            <p>Every study session brings you closer to your goals.</p>
          </div>
          <div className="welcome-icon">🚀</div>
        </section>

        <div className="dashboard-priority-layout">
        <nav className="dashboard-quick-nav" aria-label="Dashboard quick links">
          <a href="#dashboard-overview">Overview</a>
          <a href="#dashboard-alerts">Alerts</a>
          <a href="#dashboard-coach">Study Coach</a>
          <a href="#dashboard-focus-timer">Focus timer</a>
          <a href="#dashboard-subjects">Subject insights</a>
          <button type="button" onClick={openAddSessionForm}>+ Add session</button>
        </nav>

        <section id="dashboard-focus-timer" className="focus-timer panel" aria-labelledby="focus-timer-title">
          <div className="focus-timer-heading">
            <div>
              <p className="focus-timer-eyebrow">FOCUS MODE</p>
              <h2 id="focus-timer-title">One task at a time</h2>
              <p>Set aside a focused block for the subject you choose.</p>
            </div>
            <span className="focus-timer-tag">⏱️ Focus timer</span>
          </div>

          <div className="focus-timer-content">
            <div
              className="timer-ring"
              style={{ '--timer-progress': `${timerProgress}%` }}
            >
              <div className="timer-ring-content">
                <strong>{timerDisplay}</strong>
                <span>
                  {timerFinished
                    ? 'COMPLETE'
                    : timerRunning
                      ? 'FOCUSING'
                      : 'READY'}
                </span>
              </div>
            </div>

            <div className="focus-timer-controls">
              <label>
                Subject
                <select
                  value={focusSubject}
                  disabled={timerRunning || timerFinished}
                  onChange={event => setFocusSubject(event.target.value)}
                >
                  <option value="">Choose a subject</option>
                  {studySubjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </label>

              <label>
                Focus length
                <select
                  value={timerMinutes}
                  disabled={timerRunning || timerFinished}
                  onChange={changeFocusDuration}
                >
                  <option value="15">15 minutes</option>
                  <option value="25">25 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
              </label>

              <div className="focus-timer-actions">
                {timerRunning ? (
                  <button className="add-button" type="button" onClick={pauseFocusTimer}>
                    Pause
                  </button>
                ) : (
                  <button
                    className="add-button"
                    type="button"
                    onClick={startFocusTimer}
                    disabled={!focusSubject || timerFinished}
                  >
                    {secondsRemaining < timerMinutes * 60 ? 'Resume' : 'Start focus'}
                  </button>
                )}
                <button className="timer-reset-button" type="button" onClick={resetFocusTimer}>
                  Reset
                </button>
                {timerFinished && (
                  <button
                    className="timer-log-button"
                    type="button"
                    onClick={openFocusSessionForm}
                  >
                    Log focus session
                  </button>
                )}
              </div>
              <p className="focus-timer-hint" aria-live="polite">
                {timerFinished
                  ? 'Nice work! Log this focus block in your study history.'
                  : focusSubject
                    ? 'Choose a subject and focus length, then start when you’re ready.'
                    : 'Choose a subject to start your focus timer.'}
              </p>
            </div>
          </div>
        </section>

        <div id="dashboard-overview" className="dashboard-overview">
        <div className="section-heading">
          <h2 className="section-title">Your Overview</h2>
          <button className="add-button" onClick={openAddSessionForm}>
            + Add Study Session
          </button>
        </div>

        
<section className="stats">
  <div className="stat-card">
    <p>Study Time Today</p>
    <h2>{Math.floor(todayMinutes / 60)}h {todayMinutes % 60}m</h2>
    <span>Today's progress</span>
  </div>

  <div className="stat-card">
    <p>Weekly Study Time</p>
    <h2>{Math.floor(weeklyMinutes / 60)}h {weeklyMinutes % 60}m</h2>
    <span>This week's progress</span>
  </div>

  <div className="stat-card">
    <p>Study Sessions</p>
    <h2>{sessions.length}</h2>
    <span>Total sessions recorded</span>
  </div>

  <div className="stat-card">
    <p>Active Subjects</p>
    <h2>{activeSubjects}</h2>
    <span>Subjects studied</span>
  </div>

  <div className="stat-card streak-card">
    <p>Current Study Streak</p>
    <h2>🔥 {currentStreak} day{currentStreak === 1 ? '' : 's'}</h2>
    <span>Longest streak: {longestStreak} day{longestStreak === 1 ? '' : 's'}</span>
  </div>
</section>

        </div>
        <div id="dashboard-subjects" className="dashboard-performance">
{/* Weakest Subject Card */}
{/* Weakest Subject Card */}
<section className={`panel weakest-subject-card ${
  sessions.length > 0 && lowestConfidence === 5
    ? 'all-subjects-good'
    : ''
}`}>
  <div>
    <p>📊 Subject Performance</p>

    {sessions.length === 0 ? (
      <h2>No data yet</h2>
    ) : (
      <>
        <h2>
          {weakestSubjects.map(item => item.subject).join(', ')}
        </h2>
        <span>
          Lowest recorded confidence: {lowestConfidence} / 5
        </span>
        <p>
          {lowestConfidence === 5
            ? 'Your confidence is 5/5 across every subject. Keep it up!'
            : 'Based on the confidence ratings you entered. Give this subject extra revision time.'}
        </p>
      </>
    )}
  </div>
</section>

{sessions.length > 0 && (
  <section className="panel dashboard-subject-chart">
    <div className="subject-chart-heading">
      <div>
        <h2>Study time by subject</h2>
        <p>Last 7 days</p>
      </div>
    </div>
    <div className="dashboard-chart-list">
      {subjectStudyMinutes.map(item => {
        const last7DaysMinutes = sessions
          .filter(session =>
            session.subject === item.subject &&
            session.date >= sevenDaysAgo &&
            session.date <= today
          )
          .reduce((total, session) => total + Number(session.duration), 0)
        const maxMinutes = Math.max(
          ...subjectStudyMinutes.map(subject =>
            sessions
              .filter(session =>
                session.subject === subject.subject &&
                session.date >= sevenDaysAgo &&
                session.date <= today
              )
              .reduce((total, session) => total + Number(session.duration), 0)
          ),
          60
        )

        return (
          <div className="dashboard-chart-row" key={item.subject}>
            <div className="dashboard-chart-label">
              <strong>{item.subject}</strong>
              <span>{formatDuration(last7DaysMinutes)}</span>
            </div>
            <div className="dashboard-chart-track">
              <div
                className="dashboard-chart-fill"
                style={{ width: `${(last7DaysMinutes / maxMinutes) * 100}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  </section>
)}

        </div>

<section id="dashboard-coach" className="study-coach panel" aria-labelledby="study-coach-title">
  <div className="study-coach-heading">
    <div className="coach-title-group">
      <span className="coach-sparkle" aria-hidden="true">✦</span>
      <div>
        <p className="coach-eyebrow">YOUR PERSONAL STUDY GUIDE</p>
        <h2 id="study-coach-title">Study Coach</h2>
        <p>Suggestions based on your sessions, confidence ratings, and goals.</p>
      </div>
    </div>
    <span className="coach-privacy">Private to this device</span>
  </div>

  <div className="coach-suggestions">
    {coachSuggestions.map(suggestion => (
      <article className="coach-suggestion" key={suggestion.title}>
        <span className="coach-suggestion-icon" aria-hidden="true">
          {suggestion.icon}
        </span>
        <div>
          <h3>{suggestion.title}</h3>
          <p>{suggestion.message}</p>
        </div>
      </article>
    ))}
  </div>
  <p className="coach-disclaimer">
    Insights are generated locally from your saved study data. No data is sent to an AI service.
  </p>
</section>

{/* SMART ALERTS */}
<section id="dashboard-alerts" className="smart-alerts-section">
  <h2>🔔 Smart Study Alerts</h2>
  <p>Personal reminders to keep your learning on track.</p>

  {scienceDaysSince !== null && scienceDaysSince >= 3 ? (
    <div className="smart-alert revision-alert">
      <span className="smart-alert-icon">📚</span>
      <div>
        <h3>Time to revise Science!</h3>
        <p>
          You haven't studied Science for {scienceDaysSince} days. Time to revise it!
        </p>
      </div>
    </div>
  ) : null}

  {/* Subject Revision Alerts */}
  {subjectRevisionAlerts.map(alert => (
    <div className="smart-alert revision-alert" key={alert.subject}>
      <span className="smart-alert-icon">📚</span>

      <div>
        <h3>Time to revise {alert.subject}!</h3>
        <p>
          You haven't studied {alert.subject} for {alert.daysSince} days.
          Time to revise it!
        </p>
      </div>
    </div>
  ))}

  {/* Weekly Goal Alert */}
  {weeklyGoal === null ? (
    <div className="smart-alert goal-alert">
      <span className="smart-alert-icon">🎯</span>
      <div>
        <h3>No weekly goal set</h3>
        <p>Choose your own study target to see personalized weekly progress.</p>
        <button
          className="set-goal-alert-button"
          type="button"
          onClick={() => setActivePage('goals')}
        >
          Set a goal
        </button>
      </div>
    </div>
  ) : weeklyRemaining > 0 ? (
    <div className="smart-alert goal-alert">
      <span className="smart-alert-icon">🎯</span>

      <div>
        <h3>Weekly goal reminder</h3>
        <p>
          You're {formatDuration(weeklyRemaining)} short of this week's target.
        </p>
      </div>
    </div>
  ) : (
    <div className="smart-alert success-alert">
      <span className="smart-alert-icon">🎉</span>

      <div>
        <h3>Weekly goal achieved!</h3>
        <p>You've reached your weekly study target. Great work!</p>
      </div>
    </div>
  )}

  {sessions.length === 0 && (
    <div className="smart-alert revision-alert">
      <span className="smart-alert-icon">📚</span>
      <div>
        <h3>Start your study journey</h3>
        <p>Add your first session to track progress and get relevant revision reminders.</p>
        <button
          className="add-session-alert-button"
          type="button"
          onClick={openAddSessionForm}
        >
          Add session
        </button>
      </div>
    </div>
  )}

  {/* No revision reminders */}
  {sessions.length > 0 && !hasRevisionAlerts && (
    <p className="no-revision-alert">
      ✨ You're keeping up with your subjects. Keep going!
    </p>
  )}
</section>
        </div>

        </>
        )}



{activePage === 'goals' && (
  <>
    <header>
      <div>
        <p className="greeting">YOUR LEARNING TARGETS</p>
        <h1>My Study Goals 🎯</h1>
        <p className="subtext">
          Choose targets that fit your schedule. Nothing is set until you choose it.
        </p>
      </div>
    </header>

    {dailyGoal === null && weeklyGoal === null && (
      <section className="panel goal-setup-prompt">
        <span aria-hidden="true">🎯</span>
        <div>
          <h2>Start with a goal that works for you</h2>
          <p>Set a daily target, a weekly target, or both. Your progress will appear here once you save one.</p>
        </div>
      </section>
    )}

    <section className="goal-settings">
      <div className="panel goal-setting-card">
        <div className="goal-setting-icon">☀️</div>
        <h3>Daily Study Goal</h3>
        <p>How many minutes do you want to study every day?</p>

        <label htmlFor="daily-goal-input">Daily target (minutes)</label>
        <input
          id="daily-goal-input"
          type="number"
          min="1"
          max="1440"
          step="1"
          placeholder="e.g. 90"
          value={draftDailyGoal}
          onChange={e => setDraftDailyGoal(e.target.value)}
        />

        <span className="goal-hint">
          {dailyGoal === null
            ? 'No daily goal set yet.'
            : `Current target: ${Math.floor(dailyGoal / 60)}h ${dailyGoal % 60}m per day.`}
        </span>
      </div>

      <div className="panel goal-setting-card">
        <div className="goal-setting-icon">📅</div>
        <h3>Weekly Study Goal</h3>
        <p>How many minutes do you want to study every week?</p>

        <label htmlFor="weekly-goal-input">Weekly target (minutes)</label>
        <input
          id="weekly-goal-input"
          type="number"
          min="1"
          max="10080"
          step="1"
          placeholder="e.g. 600"
          value={draftWeeklyGoal}
          onChange={e => setDraftWeeklyGoal(e.target.value)}
        />

        <span className="goal-hint">
          {weeklyGoal === null
            ? 'No weekly goal set yet.'
            : `Current target: ${Math.floor(weeklyGoal / 60)}h ${weeklyGoal % 60}m per week.`}
        </span>
      </div>
    </section>


<div className="goal-save-area">
  <button
    className="add-button"
    onClick={requestGoalSave}
  >
    Save Changes
  </button>
</div>
{goalError && <p className="goal-error" role="alert">{goalError}</p>}

{showGoalConfirm && createPortal(
  <>
    <div
      className="modal-backdrop"
      onClick={() => {
        setDraftDailyGoal(dailyGoal)
        setDraftWeeklyGoal(weeklyGoal)
        setGoalError('')
        setShowGoalConfirm(false)
      }}
    />

    <div className="goal-confirm-modal">
      <div className="goal-confirm-icon">🎯</div>
      <h2>Are you sure?</h2>
      <p>
        Do you want to save your new daily and weekly study goals?
      </p>

      <div className="goal-confirm-actions">
        <button
          className="cancel-button"
          onClick={() => {
            setDraftDailyGoal(dailyGoal)
            setDraftWeeklyGoal(weeklyGoal)
            setGoalError('')
            setShowGoalConfirm(false)
          }}
        >
          Cancel
        </button>

        <button
          className="add-button"
          onClick={() => {
            setDailyGoal(draftDailyGoal === '' ? null : Number(draftDailyGoal))
            setWeeklyGoal(draftWeeklyGoal === '' ? null : Number(draftWeeklyGoal))
            localStorage.setItem('studysprint-goals-configured', 'true')
            setShowGoalConfirm(false)
          }}
        >
          Yes, Save Changes
        </button>
      </div>
    </div>
  </>,
  document.body
)}


    <div className="section-heading">
      <h2 className="section-title">Your Progress</h2>
      <span>Keep going!</span>
    </div>

    <section className="goals-grid">
      <div className="panel goal-card">
        <div className="goal-heading">
          <h3>☀️ Daily Progress</h3>
          <strong>{dailyGoal === null ? 'Not set' : `${dailyProgress}%`}</strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill daily-fill"
            style={{ width: `${Math.min(dailyProgress, 100)}%` }}
          />
        </div>

        <p>
          {dailyGoal === null
            ? 'Set a daily target to track today’s progress.'
            : `${todayMinutes} / ${dailyGoal} minutes completed today`}
        </p>

        <span>
          {dailyGoal === null
            ? 'Add a daily target above to see your progress.'
            : dailyRemaining > 0
              ? `${dailyRemaining} minutes left to reach your goal.`
              : 'Congratulations! You reached your daily goal! 🎉'}
        </span>
      </div>

      <div className="panel goal-card">
        <div className="goal-heading">
          <h3>📅 Weekly Progress</h3>
          <strong>{weeklyGoal === null ? 'Not set' : `${weeklyProgress}%`}</strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill weekly-fill"
            style={{ width: `${Math.min(weeklyProgress, 100)}%` }}
          />
        </div>

        <p>
          {weeklyGoal === null
            ? 'Set a weekly target to track your progress.'
            : `${weeklyMinutes} / ${weeklyGoal} minutes completed this week`}
        </p>

        <span>
          {weeklyGoal === null
            ? 'Add a weekly target above to see your progress.'
            : weeklyRemaining > 0
              ? `${weeklyRemaining} minutes left to reach your weekly goal.`
              : 'Amazing! You reached your weekly goal! 🎉'}
        </span>
      </div>
    </section>

    <section className="panel goal-history-chart">
      <div className="goal-chart-heading">
        <div>
          <h2>Daily study time</h2>
          <p>
            {dailyGoal === null
              ? 'Your study time over the last 7 days. Set a daily goal to add a target line.'
              : 'Compare your study time with your daily target over the last 7 days.'}
          </p>
        </div>
        <div className="goal-chart-legend">
          <span><i className="legend-studied" /> Studied</span>
          {dailyGoal !== null && <span><i className="legend-target" /> Daily target</span>}
        </div>
      </div>

      <div className="chart-bars goal-chart-bars">
        {lastSevenDays.map(day => (
          <div className="chart-column" key={day.dateKey}>
            <span className="chart-value">{day.minutes}m</span>
            <div className="chart-bar-area goal-chart-bar-area">
              {dailyGoal !== null && (
                <div
                  className="goal-chart-target-line"
                  style={{ bottom: `${(dailyGoal / goalChartScale) * 100}%` }}
                  aria-hidden="true"
                />
              )}
              <div
                className="chart-bar"
                style={{
                  height: `${(day.minutes / goalChartScale) * 100}%`,
                  zIndex: 1
                }}
              />
            </div>
            <span className="chart-day">{day.label}</span>
          </div>
        ))}
      </div>
    </section>
  </>
)}


{/* MY SUBJECTS PAGE */}

{activePage === 'subjects' && (
  <>
    <header>
      <div>
        <p className="greeting">YOUR LEARNING SPACE</p>
        <h1>My Subjects 📚</h1>
        <p className="subtext">Explore your learning journey.</p>
      </div>
    </header>

    <div className="section-heading">
      <h2 className="section-title">Your Subjects</h2>
      <span>{activeSubjects} subjects</span>
    </div>

    <section className="subjects-grid">
      {activeSubjects === 0 ? (
        <div className="panel empty-subjects">
          <span>📚</span>
          <h2>No subjects yet</h2>
          <p>Add your first study session to see your subjects here.</p>
        </div>
      ) : (
        [...new Set(sessions.map(session => session.subject))].map(subject => {
          const subjectSessions = sessions.filter(
            session => session.subject === subject
          )

          const subjectMinutes = subjectSessions.reduce(
            (total, session) => total + Number(session.duration),
            0
          )

          return (
            <div className="panel subject-card" key={subject}>
              <div className="subject-icon">📘</div>
              <h3>{subject}</h3>
              <p>{subjectSessions.length} study sessions</p>
              <h2>
                {Math.floor(subjectMinutes / 60)}h {subjectMinutes % 60}m
              </h2>
              <span>Total study time</span>
            </div>
          )
        })
      )}
    </section>
  </>
)}


{activePage === 'sessions' && (
  <>
    <header>
      <div>
        <p className="greeting">YOUR LEARNING HISTORY</p>
        <h1>Study Sessions ⏱️</h1>
        <p className="subtext">
          Track, review and manage all your study sessions.
        </p>
      </div>
    </header>

    <div className="section-heading">
      <h2 className="section-title">All Study Sessions</h2>
      <span>{filteredSessions.length} sessions</span>
    </div>

    <div className="filter-controls">
      <input
        type="text"
        placeholder="Search sessions..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      <select
        value={filterSubject}
        onChange={(e) => setFilterSubject(e.target.value)}
      >
        <option value="all">All Subjects</option>
        {[...new Set(sessions.map(session => session.subject))].map(subject => (
          <option key={subject} value={subject}>{subject}</option>
        ))}
      </select>

      <label className="date-filter">
        <span>From</span>
        <input
          type="date"
          value={filterStartDate}
          max={filterEndDate || today}
          onChange={(e) => setFilterStartDate(e.target.value)}
        />
      </label>

      <label className="date-filter">
        <span>To</span>
        <input
          type="date"
          value={filterEndDate}
          min={filterStartDate}
          max={today}
          onChange={(e) => setFilterEndDate(e.target.value)}
        />
      </label>

      <button
        onClick={() => {
          setSearchTerm('')
          setFilterSubject('all')
          setFilterStartDate('')
          setFilterEndDate('')
        }}
      >
        Clear Filters
      </button>
    </div>

    <section className="sessions-list">
      {filteredSessions.length === 0 ? (
        <div className="panel empty-subjects">
          <span>📖</span>
          <h2>No study sessions found</h2>
          <p>Try changing your search or filters.</p>
        </div>
      ) : (
        filteredSessions.map(session => (
          <div className="panel session-card" key={session.id}>
            <div className="study-session-detail">
              <h3>{session.subject}</h3>
              <p>{session.topic || 'Study session'}</p>
              <span>{session.date} · {session.duration} minutes</span>
            </div>

            <div className="study-session-actions">
              <button onClick={() => handleEdit(session)}>Edit</button>
              <button onClick={() => handleDelete(session.id)}>Delete</button>
            </div>
          </div>
        ))
      )}
    </section>
  </>
)}


{activePage === 'analytics' && (
  <>
    <header>
      <div>
        <p className="greeting">YOUR STUDY PERFORMANCE</p>
        <h1>Analytics 📊</h1>
        <p className="subtext">
          Understand your progress and improve your study habits.
        </p>
      </div>
    </header>

    {/* Overview Cards */}
    <section className="analytics-stats">
      <div className="panel analytics-card">
        <span>📚</span>
        <p>Total Study Time</p>
        <h2>
          {Math.floor(
            sessions.reduce((total, s) => total + Number(s.duration), 0) / 60
          )}h{' '}
          {sessions.reduce((total, s) => total + Number(s.duration), 0) % 60}m
        </h2>
      </div>

      <div className="panel analytics-card">
        <span>⏱️</span>
        <p>Total Sessions</p>
        <h2>{sessions.length}</h2>
      </div>

      <div className="panel analytics-card">
        <span>⚡</span>
        <p>Average Session</p>
        <h2>
          {sessions.length > 0
            ? Math.round(
                sessions.reduce((total, s) => total + Number(s.duration), 0) /
                sessions.length
              )
            : 0} min
        </h2>
      </div>
    </section>

    {/* Weekly Chart */}
    <section className="panel analytics-chart">
      <h2>Last 7 Days</h2>
      <p>Your daily study activity</p>

      <div className="chart-bars">
        {(() => {
          const days = Array.from({ length: 7 }, (_, index) => {
            const date = new Date()
            date.setDate(date.getDate() - (6 - index))

            const dateKey = [
              date.getFullYear(),
              String(date.getMonth() + 1).padStart(2, '0'),
              String(date.getDate()).padStart(2, '0')
            ].join('-')

            const minutes = sessions
              .filter(session => session.date === dateKey)
              .reduce((total, session) => total + Number(session.duration), 0)

            return {
              label: date.toLocaleDateString('en-US', { weekday: 'short' }),
              minutes
            }
          })

          const maxMinutes = Math.max(
            ...days.map(day => day.minutes),
            60
          )

          return days.map((day, index) => (
            <div className="chart-column" key={index}>
              <span className="chart-value">{day.minutes}m</span>

              <div className="chart-bar-area">
                <div
                  className="chart-bar"
                  style={{
                    height: `${Math.max(
                      day.minutes > 0 ? (day.minutes / maxMinutes) * 100 : 0,
                      day.minutes > 0 ? 5 : 0
                    )}%`
                  }}
                />
              </div>

              <span className="chart-day">{day.label}</span>
            </div>
          ))
        })()}
      </div>
    </section>

    {/* Subject Analysis */}
    <section className="panel subject-analytics">
      <h2>Subject-wise Analysis</h2>
      <p>See how you distribute your study time.</p>

      {sessions.length === 0 ? (
        <p className="analytics-empty">
          Add study sessions to see your subject analysis.
        </p>
      ) : (
        [...new Set(sessions.map(session => session.subject))].map(subject => {
          const minutes = sessions
            .filter(session => session.subject === subject)
            .reduce((total, session) => total + Number(session.duration), 0)

          const totalMinutes = sessions.reduce(
            (total, session) => total + Number(session.duration),
            0
          )

          const percentage = totalMinutes > 0
            ? (minutes / totalMinutes) * 100
            : 0

          return (
            <div className="subject-analysis-item" key={subject}>
              <div className="subject-analysis-heading">
                <strong>{subject}</strong>
                <span>{Math.round(percentage)}% · {minutes} min</span>
              </div>

              <div className="analysis-progress-track">
                <div
                  className="analysis-progress-fill"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          )
        })
      )}
    </section>
  </>
)}

{showForm && createPortal(
  <>
    <div className="modal-backdrop" onClick={closeSessionForm} />
    <section
      className="session-form panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-form-title"
    >
      <div className="form-heading">
        <div>
          <h2 id="session-form-title">
            {editingId !== null ? 'Edit Study Session' : 'Add Study Session'}
          </h2>
          <p>Record what you studied today.</p>
        </div>
        <button className="close-button" type="button" onClick={closeSessionForm}>
          ✕
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <label>
          Subject *
          <select name="subject" value={formData.subject} onChange={handleChange}>
            <option value="">Select a subject</option>
            {studySubjects.map(subject => (
              <option key={subject} value={subject}>{subject}</option>
            ))}
          </select>
        </label>

        <label>
          Study Date *
          <input
            type="date"
            name="date"
            value={formData.date}
            max={new Date().toLocaleDateString('en-CA')}
            onChange={handleChange}
          />
        </label>

        <label>
          Duration (minutes) *
          <input
            type="number"
            name="duration"
            placeholder="e.g. 60"
            min="1"
            max="1440"
            value={formData.duration}
            onChange={handleChange}
          />
        </label>

        <label>
          Confidence Level *
          <select
            name="confidence"
            value={formData.confidence}
            onChange={handleChange}
          >
            <option value="1">1 - Not confident</option>
            <option value="2">2 - Slightly confident</option>
            <option value="3">3 - Moderately confident</option>
            <option value="4">4 - Confident</option>
            <option value="5">5 - Very confident</option>
          </select>
        </label>

        <label>
          Topic Studied (optional)
          <input
            type="text"
            name="topic"
            placeholder="e.g. Reproduction in organisms"
            value={formData.topic}
            onChange={handleChange}
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions full-width">
          <button type="button" className="cancel-button" onClick={closeSessionForm}>
            Cancel
          </button>
          <button type="submit" className="add-button">
            {editingId !== null ? 'Update Session' : 'Save Session'}
          </button>
        </div>
      </form>
    </section>
  </>,
  document.body
)}

      </main>
    </div>
    </>
  )
}

export default App
