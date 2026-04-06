import { useState, useRef, useEffect, useCallback } from 'react'

// NASA YouTube channel ID for live embed
const NASA_CHANNEL_ID = 'UCLA_DiR1FfKNvjuUpBHmylQ'

// Multiple embed strategies for NASA live coverage
function getEmbedUrl(): string {
  // Primary: NASA YouTube channel live stream
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `https://www.youtube.com/embed/live_stream?channel=${NASA_CHANNEL_ID}&autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&showinfo=0&enablejsapi=1&origin=${encodeURIComponent(origin)}`
}

// Fallback: NASA+ or a specific known Artemis II stream
function getFallbackUrl(): string {
  return `https://www.youtube.com/embed?listType=search&list=NASA+Artemis+II+live&autoplay=1&mute=1&controls=0&modestbranding=1&rel=0`
}

export default function LiveBroadcast() {
  const [isOpen, setIsOpen] = useState(false)
  const [volume, setVolume] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)
  const [embedUrl, setEmbedUrl] = useState(getEmbedUrl)
  const [useFallback, setUseFallback] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const togglePanel = useCallback(() => {
    if (isOpen) {
      setIsAnimating(true)
      setTimeout(() => {
        setIsOpen(false)
        setIsAnimating(false)
      }, 300)
    } else {
      setIsOpen(true)
    }
  }, [isOpen])

  // If primary embed fails, try fallback after a timeout
  useEffect(() => {
    if (isOpen && !useFallback) {
      const timeout = setTimeout(() => {
        // Switch to fallback if no load event
        setUseFallback(true)
        setEmbedUrl(getFallbackUrl())
      }, 8000)
      return () => clearTimeout(timeout)
    }
  }, [isOpen, useFallback])

  // Send volume command to YouTube iframe
  useEffect(() => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      const message = JSON.stringify({
        event: 'command',
        func: volume > 0 ? 'unMute' : 'mute',
        args: [],
      })
      iframeRef.current.contentWindow.postMessage(message, '*')

      if (volume > 0) {
        const volMessage = JSON.stringify({
          event: 'command',
          func: 'setVolume',
          args: [volume],
        })
        iframeRef.current.contentWindow.postMessage(volMessage, '*')
      }
    }
  }, [volume])

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={togglePanel}
        id="broadcast-toggle"
        className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full transition-smooth cursor-pointer ${
          isOpen
            ? 'bg-white/[0.06] border border-white/[0.1] text-foreground/70 hover:bg-white/[0.1]'
            : 'glass-panel text-foreground hover:bg-white/[0.06]'
        }`}
        style={{ backdropFilter: 'blur(12px)' }}
      >
        {isOpen ? (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
            <span className="text-xs font-medium">Close</span>
          </>
        ) : (
          <>
            <span className="live-badge" style={{ padding: '2px 8px', fontSize: '10px' }}>
              <span className="dot" style={{ width: '5px', height: '5px' }}></span>
              LIVE
            </span>
            <span className="text-xs font-medium">NASA TV</span>
          </>
        )}
      </button>

      {/* Broadcast Panel */}
      {(isOpen || isAnimating) && (
        <div
          id="broadcast-panel"
          className={`fixed bottom-16 right-6 z-40 w-[420px] ${
            isOpen && !isAnimating ? 'animate-slide-in-right' : ''
          } ${isAnimating && !isOpen ? 'animate-slide-out-right' : ''}`}
        >
          <div className="glass-panel overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <span className="live-badge">
                  <span className="dot"></span>
                  LIVE
                </span>
                <span className="text-xs text-foreground/70 font-medium">NASA Mission Coverage</span>
              </div>
            </div>

            {/* Video */}
            <div className="relative w-full aspect-video bg-black">
              <iframe
                ref={iframeRef}
                src={embedUrl}
                title="NASA Artemis II Live Coverage"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* Volume Control */}
            <div className="flex items-center gap-3 px-4 py-3 bg-black/30">
              <button
                id="volume-toggle"
                onClick={() => setVolume(volume > 0 ? 0 : 50)}
                className="text-foreground/60 hover:text-foreground transition-smooth cursor-pointer flex-shrink-0"
              >
                {volume > 0 ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <line x1="23" y1="9" x2="17" y2="15"></line>
                    <line x1="17" y1="9" x2="23" y2="15"></line>
                  </svg>
                )}
              </button>

              <input
                id="volume-slider"
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="flex-1 h-1 appearance-none rounded-full cursor-pointer"
                style={{
                  background: `linear-gradient(to right, hsl(213 60% 50%) ${volume}%, hsl(220 20% 20%) ${volume}%)`,
                  accentColor: 'hsl(213 60% 50%)',
                }}
              />

              <span className="text-[10px] text-muted-foreground font-mono w-7 text-right">
                {volume}%
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
