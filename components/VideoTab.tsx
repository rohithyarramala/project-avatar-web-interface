"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { useAvatar } from "@/hooks/useAvatar"

// // --- CONFIG: Path to your idle video ---
// const IDLE_VIDEO_URL = "/yamini_face.mp4" 


interface VideoTabProps {
  agentId: string
}

export default function VideoTab({ agentId }: VideoTabProps) {
  const IDLE_VIDEO_URL = `/${agentId.toLowerCase()}_face.mp4`
  const mainVideoRef = useRef<HTMLVideoElement>(null)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const preloadVideoRef = useRef<HTMLVideoElement>(null)
  const recognitionRef = useRef<any>(null)
  const [status, setStatus] = useState<"idle" | "connecting" | "live">("idle")
  const [aiText, setAiText] = useState("") 
  const [userTranscript, setUserTranscript] = useState("")
  const [isPlaying, setIsPlaying] = useState(false)
  const [swapViews, setSwapViews] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isCamOff, setIsCamOff] = useState(false)
  const [showCC, setShowCC] = useState(true)
  const [playbackState, setPlaybackState] = useState<"listening" | "thinking" | "speaking">("listening")
  const { sendMessage, videoQueue, setVideoQueue, messages, interrupt, isConnected } = useAvatar("video", agentId)

  const startMic = useCallback(() => {
    if (recognitionRef.current && status === "live" && !isMuted) {
      try {
        recognitionRef.current.start()
      } catch (e) { /* already running */ }
    }
  }, [status, isMuted])

  // --- OPTIMIZED PLAYBACK MANAGER WITH IDLE LOOP ---
  useEffect(() => {
    const video = mainVideoRef.current
    if (!video || status !== "live") return

    // 1. Preload the next video in the response queue
    if (videoQueue.length > 1 && preloadVideoRef.current) {
      preloadVideoRef.current.src = videoQueue[1]
      preloadVideoRef.current.load()
    }

    const handlePlayback = async () => {
      if (videoQueue.length > 0 && !isPlaying) {
        // --- PLAY AI RESPONSE ---
        setIsPlaying(true)
        setPlaybackState("speaking")
        video.src = videoQueue[0]
        video.loop = false // Do not loop responses
        video.muted = false // Ensure sound is on
        try {
          await video.play()
          recognitionRef.current?.stop() // Stop mic while AI talks
        } catch (e) { console.error(e) }

      } else if (videoQueue.length === 0 && !isPlaying) {
        // --- PLAY IDLE LOOP ---
        // Only set src if it's not already playing the idle video
        const currentSrc = video.src.split('?')[0]
        if (!currentSrc.endsWith(IDLE_VIDEO_URL)) {
          video.src = IDLE_VIDEO_URL
          video.loop = true // Loop the breathing/blinking
          video.muted = true // Keep idle loop quiet
          setPlaybackState("listening")
          try {
            await video.play()
            startMic() // Start listening while idling
          } catch (e) { console.error(e) }
        }
      }
    }

    video.onended = () => {
      if (!video.loop) { // Only trigger logic if it was a response, not an idle loop
        setIsPlaying(false)
        setVideoQueue(prev => prev.slice(1))
        setPlaybackState("thinking")
      }
    }

    handlePlayback()
  }, [videoQueue, isPlaying, status, setVideoQueue, startMic])

  // --- SPEECH RECOGNITION ---
  const initSpeech = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) return
    const recognition = new SpeechRecognition()
    recognition.continuous = false 
    recognition.interimResults = true

    recognition.onstart = () => {
      if (isPlaying) {
        interrupt()
        setIsPlaying(false)
      }
    }

    recognition.onresult = (event: any) => {
      let interim = ""
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          const text = event.results[i][0].transcript
          if (text.trim()) sendMessage(text)
          setUserTranscript("")
        } else { interim += event.results[i][0].transcript }
      }
      setUserTranscript(interim)
    }

    recognition.onend = () => {
      if (status === "live" && !isPlaying && videoQueue.length === 0) startMic()
    }

    recognitionRef.current = recognition
    recognition.start()
  }, [interrupt, sendMessage, isPlaying, videoQueue, status, startMic])

  useEffect(() => {
    const lastMsg = messages[messages.length - 1]
    if (lastMsg?.role === "ai") setAiText(lastMsg.content)
  }, [messages])

  const startCall = async () => {
    setStatus("connecting")
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      if (localVideoRef.current) localVideoRef.current.srcObject = stream
      initSpeech()
      setStatus("live")
    } catch (err) { setStatus("idle") }
  }

  const endCall = () => {
    setStatus("idle")
    recognitionRef.current?.stop()
    const localStream = localVideoRef.current?.srcObject as MediaStream
    localStream?.getTracks().forEach(track => track.stop())
    setAiText("")
    setIsPlaying(false)
    if (mainVideoRef.current) mainVideoRef.current.src = ""
  }

  return (
    <div className="flex flex-col h-[600px] bg-zinc-950 rounded-3xl overflow-hidden border border-zinc-800 relative group shadow-2xl">
      <video ref={preloadVideoRef} className="hidden" preload="auto" />

      <div className="relative flex-1 bg-black overflow-hidden">
        {/* Agent Badge */}
        <div className="absolute top-6 left-6 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10">
          <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500'} animate-pulse`} />
          <span className="text-[9px] font-black uppercase tracking-widest text-white/70">{agentId}</span>
        </div>

        {/* Status Indicator */}
        {status === "live" && (
          <div className="absolute top-6 right-6 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10">
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/80">{playbackState}</span>
            <div className={`w-2 h-2 rounded-full ${playbackState === "speaking" ? "bg-emerald-500 animate-pulse" : playbackState === "thinking" ? "bg-purple-500 animate-pulse" : "bg-blue-500 animate-pulse"}`} />
          </div>
        )}

        {/* Main AI View (Idle or Response) */}
        <video
          ref={swapViews ? localVideoRef : mainVideoRef}
          playsInline
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 
            ${status === 'live' ? 'opacity-100' : 'opacity-0'}`}
        />

        {/* CC Toggle Button */}
        {status === "live" && (
          <button
            className="absolute bottom-24 left-6 z-30 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white text-xs font-bold uppercase tracking-widest shadow-lg hover:bg-zinc-800 transition-all"
            onClick={() => setShowCC(v => !v)}
          >
            {showCC ? "CC On" : "CC Off"}
          </button>
        )}

        {/* Subtitles Overlay */}
        {showCC && (
          <div className="absolute bottom-20 left-0 right-0 z-20 flex flex-col items-center gap-3 px-10 pointer-events-none">
            {userTranscript && (
              <div className="bg-blue-500/20 backdrop-blur-md border border-blue-500/30 px-4 py-2 rounded-xl">
                <p className="text-blue-300 text-xs font-bold uppercase animate-pulse">You: {userTranscript}</p>
              </div>
            )}
            {/* Show AI text only after video/audio play starts */}
            {aiText && !userTranscript && isPlaying && (
              <div className="bg-black/60 backdrop-blur-md border border-white/10 px-6 py-3 rounded-2xl max-w-2xl text-center shadow-xl">
                <p className="text-white text-sm font-medium">{aiText}</p>
              </div>
            )}
          </div>
        )}

        {/* User PiP */}
        {status === 'live' && (
          <div onClick={() => setSwapViews(!swapViews)} className="absolute bottom-6 right-6 w-32 h-44 bg-zinc-900 rounded-2xl overflow-hidden border border-white/10 shadow-2xl z-30 cursor-pointer hover:scale-105 transition-transform">
             <video ref={swapViews ? mainVideoRef : localVideoRef} autoPlay muted className="w-full h-full object-cover" />
          </div>
        )}

        {/* Start Overlay */}
        {status !== "live" && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-zinc-950/90 backdrop-blur-sm">
             <button onClick={startCall} className="px-10 py-4 bg-white text-black font-black rounded-full uppercase tracking-widest hover:scale-105 transition-all shadow-xl">
                {status === 'connecting' ? 'Initializing Link...' : `Connect to ${agentId}`}
             </button>
          </div>
        )}
      </div>

      {/* Control Bar */}
      {status === 'live' && (
        <div className="px-8 py-5 bg-zinc-950 border-t border-zinc-900 flex items-center justify-between">
          <div className="flex items-center gap-4">
             <button onClick={endCall} className="px-6 py-2 bg-red-600 text-white text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-red-700 transition-all shadow-lg">End Call</button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">{isPlaying ? "AI Speaking" : "Listening"}</span>
            <div className={`w-2.5 h-2.5 rounded-full ${!isPlaying ? 'bg-emerald-500 animate-ping' : 'bg-zinc-800'}`} />
          </div>
        </div>
      )}
    </div>
  )
}