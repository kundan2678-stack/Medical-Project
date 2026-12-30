import { Activity, Clock, Mail, MapPin, Phone } from 'lucide-react'

/**
 * Public landing page footer with fictional clinic details and demo-only disclaimer.
 */
function Footer({ onDemoLoginClick }) {
  return (
    <footer className="border-t border-border bg-navy text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-white">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold text-white">
                MediQueue
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              Smart clinic appointment scheduling and patient queue management
              designed for modern outpatient care teams.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="#doctors-preview" className="hover:text-white transition-colors">
                  Doctor Directory Preview
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  Healthcare Services
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white transition-colors">
                  How MediQueue Works
                </a>
              </li>
              <li>
                <a href="#why-mediqueue" className="hover:text-white transition-colors">
                  Why Choose MediQueue
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Demo Roles
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={onDemoLoginClick}
                  className="text-left hover:text-white transition-colors cursor-pointer"
                >
                  Patient Portal (Demo)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onDemoLoginClick}
                  className="text-left hover:text-white transition-colors cursor-pointer"
                >
                  Doctor Workspace (Demo)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onDemoLoginClick}
                  className="text-left hover:text-white transition-colors cursor-pointer"
                >
                  Reception Queue Desk (Demo)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onDemoLoginClick}
                  className="text-left hover:text-white transition-colors cursor-pointer"
                >
                  Clinic Admin Overview (Demo)
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Fictional Demo Clinic
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                <span>240 Careview Ave, Suite 100 (Demo)</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                <span>+1 (555) 010-2040</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                <span>hello@demo.mediqueue.local</span>
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                <span>Mon–Sat · 08:00 AM – 06:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            <strong className="text-slate-200">Demo Notice:</strong> MediQueue uses
            fictional demonstration data stored locally in your browser. It does not
            provide real authentication, medical diagnosis, or clinical records storage.
          </p>
          <p className="shrink-0">&copy; 2026 MediQueue Demo</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
