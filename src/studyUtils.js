export function getSessionValidationError(formData, today) {
  if (!formData.subject || !formData.date || !formData.duration) {
    return 'Please fill in all required fields.'
  }

  if (
    !Number.isInteger(Number(formData.duration)) ||
    Number(formData.duration) <= 0 ||
    Number(formData.duration) > 1440
  ) {
    return 'Duration must be between 1 and 1440 minutes.'
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(formData.date)) {
    return 'Please enter a valid study date.'
  }

  const [year, month, day] = formData.date.split('-').map(Number)
  const parsedDate = new Date(year, month - 1, day)
  const isRealDate =
    parsedDate.getFullYear() === year &&
    parsedDate.getMonth() === month - 1 &&
    parsedDate.getDate() === day

  if (!isRealDate) {
    return 'Please enter a valid study date.'
  }

  if (formData.date > today) {
    return 'Study date cannot be in the future.'
  }

  const confidence = Number(formData.confidence)
  if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
    return 'Confidence must be between 1 and 5.'
  }

  return null
}

export function getWeakestSubjects(sessions) {
  const confidenceBySubject = new Map()

  sessions.forEach(session => {
    const confidence = Number(session.confidence ?? 3)
    if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) return

    const currentLowest = confidenceBySubject.get(session.subject)
    if (currentLowest === undefined || confidence < currentLowest) {
      confidenceBySubject.set(session.subject, confidence)
    }
  })

  if (confidenceBySubject.size === 0) return []

  const lowestConfidence = Math.min(...confidenceBySubject.values())
  return [...confidenceBySubject.entries()]
    .filter(([, confidence]) => confidence === lowestConfidence)
    .map(([subject, confidence]) => ({ subject, confidence }))
}

export function getDaysSince(studyDate, today) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/
  if (!datePattern.test(studyDate) || !datePattern.test(today)) return null

  const toUtcTimestamp = date => {
    const [year, month, day] = date.split('-').map(Number)
    const timestamp = Date.UTC(year, month - 1, day)
    const parsedDate = new Date(timestamp)

    if (
      parsedDate.getUTCFullYear() !== year ||
      parsedDate.getUTCMonth() !== month - 1 ||
      parsedDate.getUTCDate() !== day
    ) {
      return null
    }

    return timestamp
  }

  const studyTimestamp = toUtcTimestamp(studyDate)
  const todayTimestamp = toUtcTimestamp(today)
  if (studyTimestamp === null || todayTimestamp === null) return null

  return Math.floor((todayTimestamp - studyTimestamp) / (1000 * 60 * 60 * 24))
}
