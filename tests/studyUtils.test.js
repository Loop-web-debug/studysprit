import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getDaysSince,
  getSessionValidationError,
  getWeakestSubjects,
} from '../src/studyUtils.js'

const today = '2026-12-16'

function validSession(overrides = {}) {
  return {
    subject: 'Mathematics',
    date: today,
    duration: '45',
    topic: 'Algebra',
    confidence: '3',
    ...overrides,
  }
}

test('accepts a valid session including the maximum duration', () => {
  assert.equal(
    getSessionValidationError(validSession({ duration: '1440' }), today),
    null
  )
})

test('rejects missing required fields', () => {
  for (const session of [
    validSession({ subject: '' }),
    validSession({ date: '' }),
    validSession({ duration: '' }),
  ]) {
    assert.equal(
      getSessionValidationError(session, today),
      'Please fill in all required fields.'
    )
  }
})

test('accepts a session with no topic', () => {
  assert.equal(getSessionValidationError(validSession({ topic: '' }), today), null)
  assert.equal(getSessionValidationError(validSession({ topic: '   ' }), today), null)
})

test('rejects invalid durations', () => {
  for (const duration of ['0', '-1', '1.5', '1441', 'abc']) {
    assert.equal(
      getSessionValidationError(validSession({ duration }), today),
      'Duration must be between 1 and 1440 minutes.'
    )
  }
})

test('rejects impossible and future study dates', () => {
  assert.equal(
    getSessionValidationError(validSession({ date: '2026-02-30' }), today),
    'Please enter a valid study date.'
  )
  assert.equal(
    getSessionValidationError(validSession({ date: '2026-12-17' }), today),
    'Study date cannot be in the future.'
  )
})

test('rejects confidence ratings outside 1 through 5', () => {
  for (const confidence of ['0', '6', '2.5', 'nope']) {
    assert.equal(
      getSessionValidationError(validSession({ confidence }), today),
      'Confidence must be between 1 and 5.'
    )
  }
})

test('finds the subject with the lowest recorded rating, not the lowest average', () => {
  const sessions = [
    { subject: 'Mathematics', confidence: 1 },
    { subject: 'Mathematics', confidence: 5 },
    { subject: 'Biology', confidence: 2 },
  ]

  assert.deepEqual(getWeakestSubjects(sessions), [
    { subject: 'Mathematics', confidence: 1 },
  ])
})

test('includes tied weakest subjects and defaults legacy ratings', () => {
  const sessions = [
    { subject: 'History' },
    { subject: 'Science', confidence: '3' },
    { subject: 'Mathematics', confidence: '1' },
    { subject: 'Biology', confidence: 1 },
  ]

  assert.deepEqual(getWeakestSubjects(sessions), [
    { subject: 'Mathematics', confidence: 1 },
    { subject: 'Biology', confidence: 1 },
  ])
  assert.deepEqual(getWeakestSubjects([
    { subject: 'History' },
    { subject: 'Science', confidence: '3' },
  ]), [
    { subject: 'History', confidence: 3 },
    { subject: 'Science', confidence: 3 },
  ])
})

test('calculates whole calendar days for revision reminders', () => {
  assert.equal(getDaysSince('2026-12-13', today), 3)
  assert.equal(getDaysSince(today, today), 0)
})

test('does not calculate days from invalid dates', () => {
  assert.equal(getDaysSince('2026-02-30', today), null)
  assert.equal(getDaysSince('not-a-date', today), null)
})
