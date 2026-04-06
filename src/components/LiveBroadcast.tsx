import { useState, useRef, useEffect, useCallback } from 'react'

// User provided specific live stream video ID
const YOUTUBE_VIDEO_ID = 'm3kR2KK8TEs'

// Multiple embed strategies for NASA live coverage
function getEmbedUrl(): string {
  // Primary: NASA YouTube channel live stream
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&showinfo=0&enablejsapi=1&origin=${encodeURIComponent(origin)}`
}

// Fallback: NASA+ or a specific known Artemis II stream
function getFallbackUrl(): string {
  return `https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0`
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
    <div className="relative">
      {/* Toggle Button */}
      <div 
        onClick={togglePanel}
        id="broadcast-toggle"
        className="flex flex-col items-center gap-3 cursor-pointer hover:opacity-80 transition group absolute bottom-0 right-0"
      >
        <div className="w-16 h-16 rounded-full border border-white/30 flex items-center justify-center relative bg-black/20 backdrop-blur-sm">
          {isOpen ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          ) : (
            <>
              {/* Fake Camera Icon */}
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="transform group-hover:scale-110 transition duration-500">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                <circle cx="12" cy="13" r="4"></circle>
              </svg>
              {/* Arc visual */}
              <div className="absolute inset-0 rounded-full border-t-2 border-r-2 border-white/60 transform rotate-45 group-hover:rotate-180 transition duration-700"></div>
            </>
          )}
        </div>
        <div className="text-[9px] uppercase tracking-[0.15em] font-bold text-center text-white/90 leading-tight">
          CAMERA
        </div>
      </div>

      {/* Broadcast Panel */}
      {(isOpen || isAnimating) && (
        <div
          id="broadcast-panel"
          className={`fixed bottom-32 right-12 z-40 w-[420px] ${
            isOpen && !isAnimating ? 'animate-slide-in-right' : ''
          } ${isAnimating && !isOpen ? 'animate-slide-out-right' : ''}`}
        >
          <div className="glass-panel overflow-hidden border border-white/20 bg-black/40 backdrop-blur-md rounded-xl">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.1]">
              <div className="flex items-center gap-2">
                <span className="flex items-center text-[10px] bg-red-500/20 text-red-500 px-2 py-0.5 rounded uppercase font-bold border border-red-500/30 tracking-wider">
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full mr-1.5 animate-pulse"></span>
                  LIVE
                </span>
                <span className="text-xs text-white/90 font-medium tracking-wide">NASA Mission Coverage</span>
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
            <div className="flex items-center gap-4 px-4 py-4 bg-black/40">
              <button
                id="volume-toggle"
                onClick={() => setVolume(volume > 0 ? 0 : 50)}
                className="text-white/70 hover:text-white transition-smooth cursor-pointer flex-shrink-0"
              >
                {volume > 0 ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                className="flex-1 h-1.5 appearance-none rounded-full cursor-pointer bg-white/20"
                style={{
                  background: `linear-gradient(to right, hsla(190, 60%, 65%, 1) ${volume}%, hsla(0,0%,100%,0.1) ${volume}%)`,
                }}
              />

              <span className="text-[11px] text-white/50 font-mono w-7 text-right">
                {volume}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
