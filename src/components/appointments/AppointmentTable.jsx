import { Calendar, Eye, RefreshCw, Ticket, XCircle } from 'lucide-react'
import { canModifyAppointment } from '../../utils/appointmentRules'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, StatusBadge } from '../common'

/**
 * Responsive appointment table (desktop) and card list (mobile).
 */
function AppointmentTable({
  appointments = [],
  doctorsById = new Map(),
  departmentsById = new Map(),
  tokensById = new Map(),
  onView,
  onReschedule,
  onCancel,
}) {
  return (
    <div className="space-y-3">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-card border border-border bg-surface shadow-card md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs font-semibold uppercase tracking-wider text-text-muted">
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">Date &amp; Time</th>
              <th className="px-4 py-3">Token</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {appointments.map((appt) => {
              const doctor = doctorsById.get(appt.doctorId)
              const department = departmentsById.get(appt.departmentId)
              const token = appt.tokenId ? tokensById.get(appt.tokenId) : null
              const modifiable = canModifyAppointment(appt)

              return (
                <tr key={appt.id} className="hover:bg-background/40 transition-colors">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-navy">
                      {doctor ? doctor.name : appt.doctorId}
                    </p>
                    <p className="text-xs text-text-muted">
                      {department?.name ?? doctor?.specialty ?? 'General'}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-text-primary">
                      {formatDisplayDate(appt.date)}
                    </p>
                    <p className="font-mono text-xs text-text-muted">
                      {formatTimeSlotLabel(appt.time)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    {token ? (
                      <span className="inline-flex items-center gap-1 rounded-sm-token bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                        <Ticket className="h-3 w-3" aria-hidden="true" />
                        {token.tokenNumber}
                      </span>
                    ) : (
                      <span className="text-xs text-text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={appt.status} size="sm" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onView?.(appt)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View</span>
                      </Button>
                      {modifiable && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onReschedule?.(appt)}
                          >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reschedule</span>
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => onCancel?.(appt)}
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Cancel</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {appointments.map((appt) => {
          const doctor = doctorsById.get(appt.doctorId)
          const department = departmentsById.get(appt.departmentId)
          const token = appt.tokenId ? tokensById.get(appt.tokenId) : null
          const modifiable = canModifyAppointment(appt)

          return (
            <article
              key={appt.id}
              className="rounded-card border border-border bg-surface p-4 shadow-card space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy">
                    {doctor ? doctor.name : appt.doctorId}
                  </p>
                  <p className="text-xs text-text-muted">
                    {department?.name ?? doctor?.specialty ?? 'General'}
                  </p>
                </div>
                <StatusBadge status={appt.status} size="sm" />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                  <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {formatDisplayDate(appt.date)} · {formatTimeSlotLabel(appt.time)}
                </span>
                {token && (
                  <span className="rounded-sm-token bg-primary/10 px-2 py-0.5 font-mono font-semibold text-primary">
                    {token.tokenNumber}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <Button variant="ghost" size="sm" onClick={() => onView?.(appt)}>
                  View
                </Button>
                {modifiable && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => onReschedule?.(appt)}>
                      Reschedule
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => onCancel?.(appt)}>
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

export default AppointmentTable
