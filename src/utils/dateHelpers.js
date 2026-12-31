import { addDays, format, isValid, parseISO } from 'date-fns'

export const MAX_BOOKING_DAYS = 14

export const DEFAULT_CLINIC_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
]

export function getTodayIso(now = new Date()) {
  return format(now, 'yyyy-MM-dd')
}

export function getMaxBookingDateIso(now = new Date(), days = MAX_BOOKING_DAYS) {
  return format(addDays(now, days), 'yyyy-MM-dd')
}

export function getUpcomingDates(now = new Date(), days = MAX_BOOKING_DAYS) {
  const dates = []
  for (let offset = 0; offset <= days; offset += 1) {
    dates.push(format(addDays(now, offset), 'yyyy-MM-dd'))
  }
  return dates
}

export function formatDisplayDate(dateIso) {
  if (typeof dateIso !== 'string' || !dateIso) return ''
  const parsed = parseISO(dateIso)
  if (!isValid(parsed)) return dateIso
  return format(parsed, 'EEE, MMM d, yyyy')
}

export function formatTimeSlotLabel(timeStr) {
  if (typeof timeStr !== 'string' || !/^\d{2}:\d{2}$/.test(timeStr)) return timeStr
  const [hoursStr, minsStr] = timeStr.split(':')
  const hours = Number(hoursStr)
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const hour12 = hours % 12 || 12
  return `${String(hour12).padStart(2, '0')}:${minsStr} ${suffix}`
}

/**
 * Returns true if `dateIso` is today (local) and `timeSlot` (HH:mm) is <= current local time.
 */
export function isPastSlotOnDate(dateIso, timeSlot, now = new Date()) {
  const todayIso = getTodayIso(now)
  if (dateIso < todayIso) return true
  if (dateIso > todayIso) return false
  if (typeof timeSlot !== 'string' || !/^\d{2}:\d{2}$/.test(timeSlot)) return false

  const [slotHours, slotMinutes] = timeSlot.split(':').map(Number)
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const slotTotalMinutes = slotHours * 60 + slotMinutes
  return slotTotalMinutes <= nowMinutes
}
