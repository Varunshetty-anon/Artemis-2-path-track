import { useState, useEffect, useCallback, Suspense, useRef } from 'react'
import SpaceScene from './components/SpaceScene'
import LiveBroadcast from './components/LiveBroadcast'
import ErrorBoundary from './components/ErrorBoundary'
import { getTelemetry, getCurrentMET } from './services/telemetry'
import type { TelemetryData } from './services/telemetry'

// Helper for formatting
function formatMET(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hrs = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  // Ensure exactly D:H:M format or similar to fit the screenshot. We'll show DD:HH:MM:SS
  return `${String(days).padStart(2, '0')}:${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function formatNumber(num: number): string {
  return Math.round(num).toLocaleString('en-US')
}

// Circular progress dial component
function DashboardDial({ label, unit, value, progress, isTime = false }: { label: string, unit: string, value: string, progress: number, isTime?: boolean }) {
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - progress * circumference

  return (
    <div className="flex flex-col items-center justify-start w-28">
      {/* Dial Graphic */}
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90 pointer-events-none" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="hsla(0, 0%, 100%, 0.1)"
            strokeWidth="2"
          />
          {/* Progress arc */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="hsla(190, 60%, 65%, 0.8)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        
        {/* Value inside dial */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className={`text-[15px] font-medium tracking-wide string text-white ${isTime ? 'font-mono' : ''}`} style={{ textShadow: '0 0 8px rgba(255,255,255,0.4)' }}>
            {value}
          </span>
          {unit && (
            <span className="text-[9px] uppercase tracking-[0.15em] text-white/70 mt-0.5">
              {unit}
            </span>
          )}
        </div>
      </div>
      
      {/* Dial Label */}
      <span className="text-[9px] font-bold text-center uppercase tracking-[0.15em] text-white/90 leading-tight mt-3">
        {label.split('\\n').map((line, i) => (
          <span key={i} className="block">{line}</span>
        ))}
      </span>
    </div>
  )
}



// Loading component for 3D scene
function SceneLoader() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center" style={{ background: '#000' }}>
      <div className="w-12 h-12 rounded-full border border-white/20 border-t-white/80 animate-spin mb-4" />
      <span className="text-white/60 text-xs tracking-widest uppercase">Initializing Interface</span>
    </div>
  )
}

export default function App() {
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null)
  const [met, setMet] = useState(getCurrentMET())

  const fetchTelemetry = useCallback(async () => {
    try {
      const data = await getTelemetry()
      setTelemetry(data)
    } catch (err) {
      console.warn('Telemetry fetch failed:', err)
    }
  }, [])

  useEffect(() => {
    fetchTelemetry()
    const interval = setInterval(fetchTelemetry, 10000)
    return () => clearInterval(interval)
  }, [fetchTelemetry])

  useEffect(() => {
    const interval = setInterval(() => setMet(getCurrentMET()), 1000)
    return () => clearInterval(interval)
  }, [])

  // Calculate generic progress values for the dials (0 to 1)
  // Distance from Earth max ~250k, Moon max ~250k
  const earthProg = telemetry ? Math.min(telemetry.distanceFromEarth / 260000, 1) : 0
  const moonProg = telemetry ? Math.min(telemetry.distanceFromMoon / 260000, 1) : 0
  const velProg = telemetry ? Math.min(telemetry.velocity / 25000, 1) : 0
  const metProg = Math.min(met / 864000, 1)

  return (
    <div className="w-full h-full overflow-hidden relative" style={{ background: '#000', userSelect: 'none' }}>
      
      {/* 3D Viewport (Full Screen) */}
      <div className="absolute inset-0 z-0">
        <ErrorBoundary>
          <Suspense fallback={<SceneLoader />}>
            <SpaceScene telemetry={telemetry} />
          </Suspense>
        </ErrorBoundary>
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-8">
        
        {/* Top Region */}
        <div className="flex justify-between items-start w-full">
          {/* Logo */}
          <div className="tracking-[0.4em] text-3xl font-light text-white ml-2 pt-2">
            ARTEMIS II
          </div>
          {/* Help Icon */}
          <div className="w-8 h-8 rounded-full border border-white/30 flex items-center justify-center text-white/70 text-sm cursor-pointer hover:border-white/80 transition pointer-events-auto">
            ?
          </div>
        </div>

        {/* Bottom Region */}
        <div className="flex justify-between items-end w-full relative h-40">
          
          {/* Bottom Left: Mission View */}
          <div className="flex flex-col items-center gap-3 ml-4 pointer-events-auto cursor-pointer hover:opacity-80 transition group">
            <div className="w-16 h-16 rounded-full border border-white/30 flex items-center justify-center relative bg-black/20 backdrop-blur-sm">
              {/* Fake Orion Icon using simple CSS */}
              <div className="w-6 h-6 rounded-full bg-white/20 absolute"></div>
              <div className="w-2 h-2 rounded-full bg-white absolute z-10"></div>
              {/* Arc visual */}
              <div className="absolute inset-0 rounded-full border-b-2 border-l-2 border-white/60 transform rotate-45 group-hover:rotate-90 transition duration-500"></div>
            </div>
            <div className="text-[9px] uppercase tracking-[0.15em] font-bold text-center text-white/90 leading-tight">
              MISSION<br/>VIEW
            </div>
          </div>

          {/* Bottom Center Dials */}
          <div className="absolute left-1/2 transform -translate-x-1/2 bottom-0 flex items-end gap-6 h-auto">
            
            {/* 1. MET */}
            <DashboardDial 
              label="MISSION\nELAPSED TIME" 
              unit="D:H:M:S" 
              value={formatMET(met)} 
              progress={metProg} 
              isTime={true}
            />

            {/* 2. VELOCITY */}
            <DashboardDial 
              label="VELOCITY" 
              unit="MPH" 
              value={telemetry ? formatNumber(telemetry.velocity) : '0'} 
              progress={velProg}
            />

            {/* 3. DISTANCE FROM EARTH */}
            {telemetry && (
              <DashboardDial 
                label="DISTANCE\nFROM EARTH" 
                unit="MILES" 
                value={formatNumber(telemetry.distanceFromEarth)} 
                progress={earthProg}
              />
            )}

            {/* 4. DISTANCE TO MOON */}
            {telemetry && (
              <DashboardDial 
                label="DISTANCE\nTO MOON" 
                unit="MILES" 
                value={formatNumber(telemetry.distanceFromMoon)} 
                progress={moonProg}
              />
            )}

          </div>

          {/* Bottom Right: Camera / Broadcast */}
          <div className="pointer-events-auto mr-4">
            <LiveBroadcast />
          </div>

        </div>

      </div>

    </div>
  )
}
