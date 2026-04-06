import { useState, useEffect } from 'react'
import { getCurrentMET } from '../services/telemetry'

function formatMETCompact(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hrs = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  return `T+${String(days).padStart(2, '0')}:${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function Navbar() {
  const [met, setMet] = useState(getCurrentMET())

  useEffect(() => {
    const interval = setInterval(() => setMet(getCurrentMET()), 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <header className="fixed top-0 left-0 right-0 z-50" id="navbar">
      <nav className="flex items-center justify-between px-6 py-3" style={{ background: 'hsla(222, 47%, 4%, 0.7)', backdropFilter: 'blur(12px)' }}>
        {/* Left: Logo */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {/* NASA-style logo mark */}
            <div className="relative">
              <svg width="28" height="28" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="20" cy="20" r="18" stroke="hsl(213 60% 50%)" strokeWidth="1.5" fill="none" opacity="0.4"/>
                <circle cx="20" cy="20" r="12" stroke="hsl(213 60% 50%)" strokeWidth="1" fill="none" opacity="0.2"/>
                <ellipse cx="20" cy="20" rx="18" ry="6" stroke="hsl(213 60% 50%)" strokeWidth="1" fill="none" opacity="0.3" transform="rotate(-20 20 20)"/>
                <circle cx="20" cy="20" r="3" fill="hsl(213 60% 50%)" opacity="0.8"/>
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-foreground tracking-wider">ARTEMIS II</span>
              <span className="text-[9px] text-muted-foreground uppercase tracking-[0.15em]">Mission Tracker</span>
            </div>
          </div>
        </div>

        {/* Center: MET */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.06]">
            <span className="text-[10px] text-muted-foreground uppercase tracking-[0.1em] font-medium">MET</span>
            <span className="text-sm font-bold text-primary telemetry-value tracking-widest font-mono">
              {formatMETCompact(met)}
            </span>
          </div>
        </div>

        {/* Right: Status + Links */}
        <div className="flex items-center gap-4">
          <a
            href="https://www.nasa.gov/missions/artemis/artemis-2/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-muted-foreground hover:text-foreground transition-smooth font-medium uppercase tracking-[0.08em]"
          >
            NASA.gov
          </a>
          <a
            href="https://www.nasa.gov/trackartemis"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-muted-foreground hover:text-foreground transition-smooth font-medium uppercase tracking-[0.08em]"
          >
            AROW
          </a>
          <div className="live-badge">
            <span className="dot"></span>
            Mission Active
          </div>
        </div>
      </nav>

      {/* Bottom gradient divider */}
      <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </header>
  )
}
