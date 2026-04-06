import { useState, useEffect, useCallback, Suspense } from 'react'
import Navbar from './components/Navbar'
import SpaceScene from './components/SpaceScene'
import TelemetryPanel from './components/TelemetryPanel'
import LiveBroadcast from './components/LiveBroadcast'
import ErrorBoundary from './components/ErrorBoundary'
import { getTelemetry } from './services/telemetry'
import type { TelemetryData } from './services/telemetry'

// Loading component for 3D scene
function SceneLoader() {
  return (
    <div className="w-full h-full flex items-center justify-center" style={{ background: '#060810' }}>
      <div className="flex flex-col items-center gap-4 animate-fade-in">
        <div className="relative">
          <div
            className="w-12 h-12 rounded-full border-2"
            style={{
              borderColor: 'hsla(213, 60%, 50%, 0.2)',
              borderTopColor: 'hsl(213, 60%, 50%)',
              animation: 'orbit 1s linear infinite',
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full" style={{ background: 'hsl(213, 60%, 50%)' }} />
          </div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-sm font-medium text-foreground">Loading Mission Data</span>
          <span className="text-xs text-muted-foreground">Initializing 3D viewport...</span>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const fetchTelemetry = useCallback(async () => {
    try {
      const data = await getTelemetry()
      setTelemetry(data)
    } catch (err) {
      console.warn('Telemetry fetch failed:', err)
    }
  }, [])

  // Initial fetch and polling
  useEffect(() => {
    fetchTelemetry()
    const interval = setInterval(fetchTelemetry, 10000)
    return () => clearInterval(interval)
  }, [fetchTelemetry])

  return (
    <div className="w-full h-full overflow-hidden relative" style={{ background: '#060810' }} id="app-root">
      {/* Navbar */}
      <Navbar />

      {/* Main Content */}
      <div className="w-full h-full pt-[52px] flex">
        {/* Telemetry Sidebar */}
        <div
          className="flex-shrink-0 relative z-10"
          style={{
            width: sidebarOpen ? '300px' : '0px',
            transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            overflow: 'hidden',
          }}
        >
          <div className="w-[300px] h-full p-3 pl-3 pr-1 animate-fade-in">
            <TelemetryPanel telemetry={telemetry} />
          </div>
        </div>

        {/* Sidebar Toggle */}
        <button
          id="sidebar-toggle"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute top-1/2 z-20 cursor-pointer"
          style={{
            left: sidebarOpen ? '298px' : '4px',
            transform: 'translateY(-50%)',
            transition: 'left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <div
            className="flex items-center justify-center"
            style={{
              width: '20px',
              height: '40px',
              borderRadius: '0 6px 6px 0',
              background: 'hsla(220, 20%, 14%, 0.6)',
              border: '1px solid hsla(220, 20%, 24%, 0.4)',
              borderLeft: 'none',
              backdropFilter: 'blur(8px)',
            }}
          >
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                color: 'hsl(220, 15%, 55%)',
                transform: sidebarOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.3s ease',
              }}
            >
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </div>
        </button>

        {/* 3D Viewport */}
        <div className="flex-1 h-full relative">
          <ErrorBoundary>
            <Suspense fallback={<SceneLoader />}>
              <SpaceScene telemetry={telemetry} />
            </Suspense>
          </ErrorBoundary>

          {/* Viewport overlay info */}
          <div className="absolute bottom-4 left-4 z-10 flex items-center gap-3 pointer-events-none">
            <div
              className="px-3 py-1.5 rounded-full text-xs font-medium"
              style={{
                background: 'hsla(0, 0%, 0%, 0.4)',
                backdropFilter: 'blur(8px)',
                border: '1px solid hsla(220, 20%, 24%, 0.3)',
                color: 'hsl(220, 15%, 55%)',
              }}
            >
              Drag to orbit • Scroll to zoom • Right-click to pan
            </div>
          </div>

          {/* Mission phase overlay */}
          {telemetry && (
            <div className="absolute top-4 left-1/2 z-10 pointer-events-none" style={{ transform: 'translateX(-50%)' }}>
              <div
                className="px-5 py-2 rounded-full flex items-center gap-3"
                style={{
                  background: 'hsla(0, 0%, 0%, 0.4)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid hsla(220, 20%, 24%, 0.3)',
                }}
              >
                <div
                  className="w-1.5 h-1.5 rounded-full animate-pulse-glow"
                  style={{ background: 'hsl(213, 60%, 50%)' }}
                />
                <span className="text-xs font-medium" style={{ color: 'hsla(210, 20%, 92%, 0.8)' }}>
                  {telemetry.phase}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* YouTube Live Broadcast Panel */}
      <LiveBroadcast />
    </div>
  )
}
