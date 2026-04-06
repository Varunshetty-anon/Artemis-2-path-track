import { useState, useEffect, useRef } from 'react'
import type { TelemetryData } from '../services/telemetry'
import { MISSION_PHASES, CREW, getCurrentMET } from '../services/telemetry'

interface TelemetryPanelProps {
  telemetry: TelemetryData | null
}

function formatMET(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hrs = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  return `${String(days).padStart(2, '0')}:${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function formatDistance(km: number): string {
  if (km >= 1000) {
    return `${(km / 1000).toFixed(1)}k km`
  }
  return `${Math.round(km)} km`
}

function formatVelocity(kmh: number): string {
  return `${kmh.toFixed(0)} km/h`
}

// Animated number component
function AnimatedValue({ value, format }: { value: number; format: (v: number) => string }) {
  const [displayValue, setDisplayValue] = useState(value)
  const animationRef = useRef<number>(0)

  useEffect(() => {
    const start = displayValue
    const diff = value - start
    const duration = 800
    const startTime = Date.now()

    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(start + diff * eased)

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate)
      }
    }

    animationRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animationRef.current)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  return <span className="telemetry-value animate-count-up">{format(displayValue)}</span>
}

function TelemetryCard({ label, children, icon }: { label: string; children: React.ReactNode; icon: string }) {
  return (
    <div className="flex flex-col gap-1 p-3 rounded-lg bg-white/[0.02] border border-white/[0.04] transition-smooth hover:bg-white/[0.04]">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.1em] text-muted-foreground font-medium">
        <span className="text-sm">{icon}</span>
        {label}
      </div>
      <div className="text-lg font-semibold text-foreground">
        {children}
      </div>
    </div>
  )
}

export default function TelemetryPanel({ telemetry }: TelemetryPanelProps) {
  const [met, setMet] = useState(getCurrentMET())

  // Live MET counter
  useEffect(() => {
    const interval = setInterval(() => {
      setMet(getCurrentMET())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="glass-panel p-4 flex flex-col gap-4 h-full overflow-y-auto" id="telemetry-panel">
      {/* Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-white/[0.06]">
        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary text-sm">
          🚀
        </div>
        <div>
          <h2 className="text-sm font-semibold text-foreground">Mission Telemetry</h2>
          <p className="text-[11px] text-muted-foreground">Live spacecraft data</p>
        </div>
        <div className="ml-auto">
          <span className="live-badge">
            <span className="dot"></span>
            LIVE
          </span>
        </div>
      </div>

      {/* MET */}
      <div className="p-3 rounded-lg bg-primary/[0.06] border border-primary/[0.12]">
        <div className="text-[10px] uppercase tracking-[0.12em] text-primary/70 font-medium mb-1">
          Mission Elapsed Time
        </div>
        <div className="text-2xl font-bold text-primary telemetry-value tracking-wider">
          {formatMET(met)}
        </div>
      </div>

      {/* Telemetry cards */}
      <div className="flex flex-col gap-2">
        <TelemetryCard label="Distance from Earth" icon="🌍">
          {telemetry ? (
            <AnimatedValue value={telemetry.distanceFromEarth} format={formatDistance} />
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </TelemetryCard>

        <TelemetryCard label="Distance from Moon" icon="🌙">
          {telemetry ? (
            <AnimatedValue value={telemetry.distanceFromMoon} format={formatDistance} />
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </TelemetryCard>

        <TelemetryCard label="Velocity" icon="⚡">
          {telemetry ? (
            <AnimatedValue value={telemetry.velocity} format={formatVelocity} />
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </TelemetryCard>

        <TelemetryCard label="Mission Phase" icon="📡">
          <span className="text-sm">
            {telemetry ? telemetry.phase : '—'}
          </span>
        </TelemetryCard>
      </div>

      {/* Mission Timeline */}
      <div className="pt-2 border-t border-white/[0.06]">
        <h3 className="text-xs font-semibold text-foreground mb-3 uppercase tracking-[0.1em]">
          Mission Timeline
        </h3>
        <div className="flex flex-col gap-1.5">
          {MISSION_PHASES.map((phase, index) => {
            const currentPhaseIndex = telemetry?.phaseIndex ?? 0
            const isPast = index < currentPhaseIndex
            const isCurrent = index === currentPhaseIndex
            const isFuture = index > currentPhaseIndex

            return (
              <div
                key={phase.name}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs transition-smooth ${
                  isCurrent
                    ? 'bg-primary/10 border border-primary/20 text-primary font-medium'
                    : isPast
                    ? 'text-muted-foreground'
                    : 'text-muted-foreground/50'
                }`}
              >
                <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] flex-shrink-0 ${
                  isPast
                    ? 'bg-success/20 text-success'
                    : isCurrent
                    ? 'bg-primary/30 text-primary animate-pulse-glow'
                    : 'bg-white/[0.04] text-muted-foreground/40'
                }`}>
                  {isPast ? '✓' : isCurrent ? '●' : '○'}
                </div>
                <span className={isFuture ? 'opacity-50' : ''}>{phase.name}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Crew */}
      <div className="pt-2 border-t border-white/[0.06]">
        <h3 className="text-xs font-semibold text-foreground mb-3 uppercase tracking-[0.1em]">
          Crew
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {CREW.map((member) => (
            <div
              key={member.name}
              className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.02] border border-white/[0.04]"
            >
              <div className="w-7 h-7 rounded-full bg-accent/30 flex items-center justify-center text-[10px] font-bold text-foreground/80 flex-shrink-0">
                {member.initials}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-foreground truncate">{member.name}</div>
                <div className="text-[9px] text-muted-foreground truncate">{member.role}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
