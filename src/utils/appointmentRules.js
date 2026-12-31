import {
  DEFAULT_CLINIC_SLOTS,
  MAX_BOOKING_DAYS,
  getMaxBookingDateIso,
  getTodayIso,
  isPastSlotOnDate,
} from './dateHelpers.js'
import { isValidDateIso } from './validation.js'

export const ACTIVE_SLOT_STATUSES = ['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION']
export const PATIENT_MODIFIABLE_STATUSES = ['BOOKED', 'WAITING', 'CALLED']
export const LOCKED_APPOINTMENT_STATUSES = ['COMPLETED', 'CANCELLED', 'IN_CONSULTATION']

/**
 * Pure slot availability calculation honoring:
 * - Unavailable doctors (`available: false`) -> 0 open slots
 * - Booking window `[today, today + 14 days]`
 * - Explicit leave override (`schedule.availableSlots: []`) -> strictly 0 open slots
 * - Non-empty schedule unioned with existing appointments on that doctor+date
 * - Past time slot cutoff on today (`<= now`)
 * - Active slot occupancy excluding `excludeAppointmentId`
 */
export function getSlotBreakdownForDoctor({
  doctor,
  date,
  schedules = [],
  appointments = [],
  excludeAppointmentId = null,
  now = new Date(),
}) {
  if (!doctor || !doctor.available) {
    return {
      slots: [],
      availableSlots: [],
      isClosedBySchedule: false,
      reason: 'Doctor is currently unavailable for booking.',
    }
  }

  const todayIso = getTodayIso(now)
  const maxIso = getMaxBookingDateIso(now, MAX_BOOKING_DAYS)
  if (!isValidDateIso(date) || date < todayIso || date > maxIso) {
    return {
      slots: [],
      availableSlots: [],
      isClosedBySchedule: false,
      reason: 'Selected date is outside the 14-day booking window.',
    }
  }

  const schedule = schedules.find(
    (entry) => entry.doctorId === doctor.id && entry.date === date
  )

  if (schedule && Array.isArray(schedule.availableSlots) && schedule.availableSlots.length === 0) {
    return {
      slots: [],
      availableSlots: [],
      isClosedBySchedule: true,
      reason: 'Doctor has no open clinic slots on this date.',
    }
  }

  const doctorDateAppointments = appointments.filter(
    (appt) => !appt.isWalkIn && appt.doctorId === doctor.id && appt.date === date
  )

  let baseSlots
  if (schedule && Array.isArray(schedule.availableSlots)) {
    const merged = new Set([
      ...schedule.availableSlots,
      ...doctorDateAppointments.map((appt) => appt.time),
    ])
    baseSlots = Array.from(merged).sort()
  } else {
    baseSlots = [...DEFAULT_CLINIC_SLOTS]
  }

  const occupiedTimes = new Set(
    doctorDateAppointments
      .filter(
        (appt) =>
          appt.id !== excludeAppointmentId && ACTIVE_SLOT_STATUSES.includes(appt.status)
      )
      .map((appt) => appt.time)
  )

  const slots = baseSlots.map((time) => {
    if (isPastSlotOnDate(date, time, now)) {
      return { time, status: 'past', isAvailable: false }
    }
    if (occupiedTimes.has(time)) {
      return { time, status: 'booked', isAvailable: false }
    }
    return { time, status: 'open', isAvailable: true }
  })

  return {
    slots,
    availableSlots: slots.filter((slot) => slot.isAvailable).map((slot) => slot.time),
    isClosedBySchedule: false,
    reason: null,
  }
}

/**
 * Prevents both doctor slot double-booking and patient same-time double-booking.
 */
export function checkBookingConflict({
  patientId,
  doctorId,
  date,
  time,
  appointments = [],
  excludeAppointmentId = null,
}) {
  const activeAppointments = appointments.filter(
    (appt) =>
      !appt.isWalkIn &&
      appt.id !== excludeAppointmentId &&
      ACTIVE_SLOT_STATUSES.includes(appt.status)
  )

  const doctorConflict = activeAppointments.some(
    (appt) => appt.doctorId === doctorId && appt.date === date && appt.time === time
  )
  if (doctorConflict) {
    return {
      ok: false,
      error: 'This doctor already has an active appointment at that date and time.',
    }
  }

  const patientConflict = activeAppointments.some(
    (appt) => appt.patientId === patientId && appt.date === date && appt.time === time
  )
  if (patientConflict) {
    return {
      ok: false,
      error: 'You already have another active appointment at this date and time.',
    }
  }

  return { ok: true, error: null }
}

export function canModifyAppointment(appointment) {
  return Boolean(appointment && PATIENT_MODIFIABLE_STATUSES.includes(appointment.status))
}

/**
 * Returns true if an appointment is active and scheduled for today or a future date.
 */
export function isUpcomingAppointment(appointment, todayIso) {
  return Boolean(
    appointment &&
      ACTIVE_SLOT_STATUSES.includes(appointment.status) &&
      typeof appointment.date === 'string' &&
      appointment.date >= todayIso
  )
}
