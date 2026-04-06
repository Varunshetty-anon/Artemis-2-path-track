import { useState, useEffect, useCallback, Suspense } from 'react'
import SpaceScene from './components/SpaceScene'
import LiveBroadcast from './components/LiveBroadcast'
import ErrorBoundary from './components/ErrorBoundary'
import { getTelemetry, getCurrentMET } from './services/telemetry'
import type { TelemetryData } from './services/telemetry'

export type CameraMode = 'TRAJECTORY' | 'SPACECRAFT'

function formatMET(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hrs = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  return `${String(days).padStart(2, '0')}:${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function formatNumber(num: number): string {
  return Math.round(num).toLocaleString('en-US')
}

// Minimalist SpaceX-style dial
function DashboardDial({ label, unit, value, progress, isTime = false }: { label: string, unit: string, value: string, progress: number, isTime?: boolean }) {
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - progress * circumference

  return (
    <div className="flex flex-col items-center justify-start w-28">
      {/* Dial Graphic */}
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90 pointer-events-none" viewBox="0 0 100 100">
          {/* Background circle - thin and understated */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="hsla(0, 0%, 100%, 0.2)"
            strokeWidth="1.5"
          />
          {/* Progress arc - stark white */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="square"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        
        {/* Value inside dial - sans-serif, no glow */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className={`text-[16px] font-bold tracking-normal text-white ${isTime ? 'font-mono' : ''}`}>
            {value}
          </span>
          {unit && (
            <span className="text-[10px] uppercase font-semibold text-white/60 mt-0.5">
              {unit}
            </span>
          )}
        </div>
      </div>
      
      {/* Dial Label */}
      <span className="text-[10px] font-bold text-center uppercase tracking-widest text-white/90 mt-2 leading-tight">
        {label.split('\\n').map((line, i) => (
          <span key={i} className="block">{line}</span>
        ))}
      </span>
    </div>
  )
}

function SceneLoader() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-black">
      <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-white animate-spin mb-4" />
      <span className="text-white text-xs tracking-[0.2em] uppercase font-bold">Connecting</span>
    </div>
  )
}

export default function App() {
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null)
  const [met, setMet] = useState(getCurrentMET())
  const [cameraMode, setCameraMode] = useState<CameraMode>('SPACECRAFT')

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

  const earthProg = telemetry ? Math.min(telemetry.distanceFromEarth / 260000, 1) : 0
  const moonProg = telemetry ? Math.min(telemetry.distanceFromMoon / 260000, 1) : 0
  const velProg = telemetry ? Math.min(telemetry.velocity / 25000, 1) : 0
  const metProg = Math.min(met / 864000, 1)

  const toggleCamera = () => {
    setCameraMode(prev => prev === 'TRAJECTORY' ? 'SPACECRAFT' : 'TRAJECTORY')
  }

  return (
    <div className="w-full h-full overflow-hidden relative bg-black select-none font-sans">
      
      {/* 3D Viewport */}
      <div className="absolute inset-0 z-0">
        <ErrorBoundary>
          <Suspense fallback={<SceneLoader />}>
            <SpaceScene telemetry={telemetry} cameraMode={cameraMode} />
          </Suspense>
        </ErrorBoundary>
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-8">
        
        {/* Top Region */}
        <div className="flex justify-between items-start w-full">
          {/* Logo - SpaceX Style Wide Tracking */}
          <div className="tracking-[0.5em] text-3xl font-semibold text-white mt-2 ml-4">
            A R T E M I S   I I
          </div>
        </div>

        {/* Bottom Region */}
        <div className="flex justify-between items-end w-full relative h-32">
          
          {/* Bottom Left: Mission View Toggle */}
          <div 
            onClick={toggleCamera}
            className="flex flex-col items-center gap-2 ml-4 pointer-events-auto cursor-pointer opacity-90 hover:opacity-100 transition"
          >
            <div className="w-16 h-16 rounded-full border-2 border-white/40 flex items-center justify-center relative bg-black/40">
              {/* Simple dot or arc indicating current mode */}
              <div className={`w-3 h-3 rounded-full bg-white transition-all duration-300 ${cameraMode === 'SPACECRAFT' ? 'scale-150' : 'translate-y-2'}`} />
              <div className="absolute top-2 w-1 h-1 bg-white/80 rounded-full" />
            </div>
            <div className="text-[10px] uppercase tracking-widest font-bold text-center text-white leading-tight">
              MISSION<br/>VIEW
            </div>
          </div>

          {/* Bottom Center Dials */}
          <div className="absolute left-1/2 transform -translate-x-1/2 bottom-0 flex items-end gap-2 sm:gap-6">
            
            <DashboardDial 
              label="MISSION\nELAPSED TIME" 
              unit="D:H:M:S" 
              value={formatMET(met)} 
              progress={metProg} 
              isTime={true}
            />

            <DashboardDial 
              label="VELOCITY" 
              unit="MPH" 
              value={telemetry ? formatNumber(telemetry.velocity) : '0'} 
              progress={velProg}
            />

            {telemetry && (
              <DashboardDial 
                label="DISTANCE\nFROM EARTH" 
                unit="MILES" 
                value={formatNumber(telemetry.distanceFromEarth)} 
                progress={earthProg}
              />
            )}

            {telemetry && (
              <DashboardDial 
                label="DISTANCE\nTO MOON" 
                unit="MILES" 
                value={formatNumber(telemetry.distanceFromMoon)} 
                progress={moonProg}
              />
            )}

          </div>

          {/* Bottom Right: Live Broadcast */}
          <div className="pointer-events-auto mr-4">
            <LiveBroadcast />
          </div>

        </div>

      </div>

    </div>
  )
}
