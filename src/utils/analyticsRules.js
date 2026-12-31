import { format, isValid, parseISO, subDays } from 'date-fns'
import { ACTIVE_QUEUE_STATUSES } from './queueRules.js'

export const STATUS_META = [
  { status: 'BOOKED', label: 'Booked', barClass: 'bg-info', textClass: 'text-info' },
  { status: 'WAITING', label: 'Waiting', barClass: 'bg-warning', textClass: 'text-warning' },
  { status: 'CALLED', label: 'Called', barClass: 'bg-accent', textClass: 'text-accent' },
  {
    status: 'IN_CONSULTATION',
    label: 'In Consultation',
    barClass: 'bg-secondary',
    textClass: 'text-secondary',
  },
  {
    status: 'COMPLETED',
    label: 'Completed',
    barClass: 'bg-success',
    textClass: 'text-success',
  },
  { status: 'CANCELLED', label: 'Cancelled', barClass: 'bg-error', textClass: 'text-error' },
]

export function filterAppointmentsByRange(appointments = [], range = 'all', todayIso) {
  if (!Array.isArray(appointments)) return []
  if (range === 'today') {
    return appointments.filter((appt) => appt.date === todayIso)
  }
  if (range === '7d') {
    const anchor = parseISO(todayIso)
    const startIso = isValid(anchor) ? format(subDays(anchor, 6), 'yyyy-MM-dd') : todayIso
    return appointments.filter((appt) => appt.date >= startIso && appt.date <= todayIso)
  }
  return appointments
}

/**
 * Aggregates live clinic KPIs, status distribution, department share, doctor workload,
 * walk-in vs scheduled comparison, and 7-day trend from LocalStorage entities.
 */
export function computeClinicAnalytics({
  appointments = [],
  queueTokens = [],
  doctors = [],
  departments = [],
  patients = [],
  todayIso,
  range = 'all',
}) {
  const scopedAppointments = filterAppointmentsByRange(appointments, range, todayIso)
  const totalAppointments = scopedAppointments.length
  const todayAppointments = appointments.filter((a) => a.date === todayIso).length

  const completedCount = scopedAppointments.filter((a) => a.status === 'COMPLETED').length
  const cancelledCount = scopedAppointments.filter((a) => a.status === 'CANCELLED').length
  const activeQueueCount = queueTokens.filter(
    (t) => t.queueDate === todayIso && ACTIVE_QUEUE_STATUSES.includes(t.status)
  ).length

  const completionRate =
    totalAppointments > 0 ? Math.round((completedCount / totalAppointments) * 100) : 0
  const cancellationRate =
    totalAppointments > 0 ? Math.round((cancelledCount / totalAppointments) * 100) : 0

  const statusBreakdown = STATUS_META.map((meta) => {
    const count = scopedAppointments.filter((a) => a.status === meta.status).length
    const percentage =
      totalAppointments > 0 ? Math.round((count / totalAppointments) * 100) : 0
    return { ...meta, count, percentage }
  })

  const departmentBreakdown = departments
    .map((dept) => {
      const deptDoctors = doctors.filter((d) => d.departmentId === dept.id)
      const deptAppts = scopedAppointments.filter((a) => a.departmentId === dept.id)
      const completedInDept = deptAppts.filter((a) => a.status === 'COMPLETED').length
      const sharePct =
        totalAppointments > 0
          ? Math.round((deptAppts.length / totalAppointments) * 100)
          : 0
      return {
        id: dept.id,
        name: dept.name,
        isActive: Boolean(dept.isActive),
        doctorCount: deptDoctors.length,
        activeDoctorCount: deptDoctors.filter((d) => d.available).length,
        appointmentCount: deptAppts.length,
        completedCount: completedInDept,
        sharePct,
      }
    })
    .sort(
      (a, b) => b.appointmentCount - a.appointmentCount || a.name.localeCompare(b.name)
    )

  const doctorWorkload = doctors
    .map((doc) => {
      const docAppts = scopedAppointments.filter((a) => a.doctorId === doc.id)
      const walkInCount = docAppts.filter((a) => Boolean(a.isWalkIn)).length
      const scheduledCount = docAppts.length - walkInCount
      const docCompleted = docAppts.filter((a) => a.status === 'COMPLETED').length
      const docCancelled = docAppts.filter((a) => a.status === 'CANCELLED').length
      const docActive = docAppts.filter((a) =>
        ['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION'].includes(a.status)
      ).length
      return {
        id: doc.id,
        name: doc.name,
        specialty: doc.specialty,
        available: Boolean(doc.available),
        totalAppointments: docAppts.length,
        scheduledCount,
        walkInCount,
        completedCount: docCompleted,
        activeCount: docActive,
        cancelledCount: docCancelled,
      }
    })
    .sort(
      (a, b) => b.totalAppointments - a.totalAppointments || a.name.localeCompare(b.name)
    )

  const walkInAppointments = scopedAppointments.filter((a) => Boolean(a.isWalkIn))
  const scheduledAppointments = scopedAppointments.filter((a) => !a.isWalkIn)
  const walkInCount = walkInAppointments.length
  const scheduledCount = scheduledAppointments.length
  const walkInPct =
    totalAppointments > 0 ? Math.round((walkInCount / totalAppointments) * 100) : 0
  const scheduledPct = totalAppointments > 0 ? 100 - walkInPct : 0

  const visitTypeComparison = {
    scheduledCount,
    walkInCount,
    scheduledPct,
    walkInPct,
    completedScheduled: scheduledAppointments.filter((a) => a.status === 'COMPLETED').length,
    completedWalkIn: walkInAppointments.filter((a) => a.status === 'COMPLETED').length,
  }

  const anchorDate = parseISO(todayIso)
  const baseDate = isValid(anchorDate) ? anchorDate : new Date()
  const dailyTrend = []
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = subDays(baseDate, offset)
    const dateKey = format(day, 'yyyy-MM-dd')
    const dayAppts = appointments.filter((a) => a.date === dateKey)
    dailyTrend.push({
      date: dateKey,
      label: format(day, 'MMM d'),
      shortDay: format(day, 'EEE'),
      total: dayAppts.length,
      completed: dayAppts.filter((a) => a.status === 'COMPLETED').length,
      cancelled: dayAppts.filter((a) => a.status === 'CANCELLED').length,
      walkIn: dayAppts.filter((a) => Boolean(a.isWalkIn)).length,
      scheduled: dayAppts.filter((a) => !a.isWalkIn).length,
    })
  }

  return {
    summary: {
      totalAppointments,
      todayAppointments,
      completedCount,
      cancelledCount,
      activeQueueCount,
      completionRate,
      cancellationRate,
      totalPatients: patients.length,
      totalDoctors: doctors.length,
      activeDoctors: doctors.filter((d) => d.available).length,
      activeDepartments: departments.filter((d) => d.isActive).length,
    },
    statusBreakdown,
    departmentBreakdown,
    doctorWorkload,
    visitTypeComparison,
    dailyTrend,
  }
}
