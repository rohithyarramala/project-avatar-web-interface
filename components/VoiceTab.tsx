"use client";

import { useEffect, useState, useRef, useCallback } from "react"
import { useAvatar } from "@/hooks/useAvatar"

const states = ["listening", "thinking", "speaking"] as const
type State = typeof states[number]

interface VoiceTabProps {
  agentId: string 
}

export default function VoiceTab({ agentId }: VoiceTabProps) {
  const [state, setState] = useState<State>("listening")
  const [transcript, setTranscript] = useState("")
  const [hasInteracted, setHasInteracted] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [showCC, setShowCC] = useState(true)
  const [showTranscript, setShowTranscript] = useState(false)
  
  const { sendMessage, audioQueue, setAudioQueue, interrupt, resetSession, messages } = useAvatar("voice", agentId)
  
  const recognitionRef = useRef<any>(null)
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null)

  // --- REFS FOR SAFE STATE TRACKING ---
  const stateRef = useRef<State>(state)
  const hasInteractedRef = useRef<boolean>(hasInteracted)
  const currentAudioUrlRef = useRef<string | null>(null)
  // THE FIX: Hard Mute Flag to completely stop Echoes in Safari
  const isMutedRef = useRef<boolean>(false) 

  // Keep refs in sync with actual React state
  useEffect(() => { stateRef.current = state }, [state])
  useEffect(() => { hasInteractedRef.current = hasInteracted }, [hasInteracted])

  // --- WAKE UP & AUDIO UNLOCK ---
  const handleWake = () => {
    const unlockAudio = new Audio();
    // Tiny base64 silent audio to guarantee unlock across all browsers
    unlockAudio.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
    unlockAudio.play().then(() => {
        unlockAudio.pause();
    }).catch(() => {});

    setHasInteracted(true);
    
    // Explicitly start the microphone when the user clicks Wake
    if (recognitionRef.current) {
      try { recognitionRef.current.start() } catch (e) {}
    }
  };

  // 1. Playback Manager
  useEffect(() => {
    if (
      audioQueue.length > 0 &&
      state !== "speaking" &&
      hasInteracted &&
      transcript && transcript.trim() !== ""
    ) {
      const nextAudio = audioQueue[0]
      
      // Prevent double-firing
      if (currentAudioUrlRef.current === nextAudio) return;
      currentAudioUrlRef.current = nextAudio;

      let audio = audioPlayerRef.current
      setAudioError(null)
      setShowTranscript(false) 
      
      if (!audio) {
        audio = new Audio()
        audioPlayerRef.current = audio
      }
      
      if (!audio.paused) {
        audio.pause()
      }
      
      // FIX: HARD MUTE the mic so AI doesn't hear itself
      isMutedRef.current = true;
      if (recognitionRef.current) {
        try { recognitionRef.current.stop() } catch (e) {}
      }

      // Cleanup helper function
      const finishAudio = () => {
        setState("listening")
        currentAudioUrlRef.current = null
        setAudioQueue(prev => prev.slice(1))
        setTranscript("")
        setShowTranscript(false)
        isMutedRef.current = false; // UNMUTE
        
        // Turn mic back ON safely
        if (recognitionRef.current && hasInteractedRef.current) {
          setTimeout(() => {
            try { recognitionRef.current.start() } catch (e) {}
          }, 100)
        }
      }

      // Buffer to allow backend file to save properly (fixes 404 Event errors)
      setTimeout(() => {
        audio.src = `${nextAudio}?t=${Date.now()}` // Cache buster
        
        audio.onplay = () => {
           setState("speaking")
           setShowTranscript(true)
        }

        audio.onended = finishAudio

        audio.onerror = (e) => {
          console.error("Audio playback error:", e)
          finishAudio()
        }

        const playPromise = audio.play()
        if (playPromise !== undefined) {
          playPromise.catch((e) => {
            if (e.name !== 'AbortError') {
              setAudioError("Autoplay Blocked. Please interact with the page.")
            }
            finishAudio()
          })
        }
      }, 300); // 300ms buffer delay
    }
  }, [audioQueue, state, setAudioQueue, hasInteracted, transcript])

  // 2. Watch for AI Text
  useEffect(() => {
    const lastMsg = messages[messages.length - 1]
    if (lastMsg?.role === "ai") {
      setTranscript(lastMsg.content)
      setShowTranscript(false)
      if (state === "listening") setState("thinking")
    }
  }, [messages])

  // 3. Speech Recognition (Chrome & Safari Safe)
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onstart = () => {
      if (stateRef.current !== "speaking") {
        setState("listening")
      }
    }

    // FIX: Catch Chrome silent errors
    recognition.onerror = (event: any) => {
      console.warn("Speech recognition error:", event.error);
      // 'no-speech' happens naturally when user is quiet. We just let onend restart it.
    }

    recognition.onresult = (event: any) => {
      // SAFARI FIX: Completely ignore mic input if AI is speaking (Hard Mute)
      if (isMutedRef.current || stateRef.current === "speaking") return;

      let interim = ""
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          sendMessage(event.results[i][0].transcript)
          setState("thinking")
          setTranscript("")
        } else {
          interim += event.results[i][0].transcript
        }
      }
      
      if (stateRef.current === "listening") setTranscript(interim)
    }

    // Automatically restart the mic if Chrome times it out due to silence
    recognition.onend = () => {
      if (hasInteractedRef.current && !isMutedRef.current && stateRef.current !== "speaking") {
        try { recognition.start() } catch (e) {}
      }
    }

    recognitionRef.current = recognition

    return () => {
        recognition.stop()
    }
  }, [agentId, sendMessage])

  // 4. Manual Reset (Fixed)
  const handleReset = () => {
    interrupt()
    isMutedRef.current = true; // Lock the mic during reset
    
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause()
      audioPlayerRef.current.src = ""
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch (e) {}
    }
    
    resetSession()
    setTranscript("")
    setState("listening")
    setShowTranscript(false)
    setAudioQueue([])
    currentAudioUrlRef.current = null
    
    // Give the browser 500ms to clear memory before restarting the mic
    setTimeout(() => {
      isMutedRef.current = false;
      if (recognitionRef.current && hasInteractedRef.current) {
        try { recognitionRef.current.start() } catch (e) {}
      }
    }, 500)
  }

  // --- RENDER ---
  return (
    <div className="h-[600px] flex flex-col items-center justify-center relative overflow-hidden bg-zinc-950/20">
      {hasInteracted && (
        <div className="absolute top-6 right-6 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10">
          <span className="text-[10px] font-bold uppercase tracking-widest text-white/80">{state}</span>
          <div className={`w-2 h-2 rounded-full ${state === "speaking" ? "bg-emerald-500 animate-pulse" : state === "thinking" ? "bg-purple-500 animate-pulse" : "bg-blue-500 animate-pulse"}`} />
        </div>
      )}

      {!hasInteracted && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md">
          <button 
            onClick={handleWake}
            className="px-10 py-4 rounded-full bg-emerald-500 text-black font-black uppercase tracking-widest hover:scale-105 transition-all shadow-[0_0_30px_rgba(16,185,129,0.3)]"
          >
            Wake {agentId}
          </button>
        </div>
      )}

      <div className="relative flex items-center justify-center w-64 h-64">
        <div className={`absolute inset-0 rounded-full mix-blend-screen transition-all duration-700 blur-[45px] opacity-60
          ${state === 'listening' ? 'bg-blue-600 animate-pulse' : 
            state === 'thinking' ? 'bg-purple-600 scale-110 animate-spin-slow' : 'bg-emerald-500 scale-125'}`} 
        />
        <div className="relative z-10 w-36 h-36 rounded-full bg-black border border-zinc-800 flex items-center justify-center overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)]">
           <div className="flex items-end gap-1.5 h-10">
             {[...Array(8)].map((_, i) => (
               <div 
                 key={i}
                 className={`w-1 rounded-full bg-white transition-all duration-300
                   ${state === 'listening' ? 'h-3 animate-[bounce_1s_infinite]' : ''}
                   ${state === 'thinking' ? 'h-1 animate-pulse' : ''}
                   ${state === 'speaking' ? 'h-10' : 'h-2'}
                 `}
                 style={{ animationDelay: `${i * 0.1}s` }}
               />
             ))}
           </div>
        </div>
      </div>

      {hasInteracted && (
        <button
          className="absolute bottom-24 left-6 z-30 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white text-xs font-bold uppercase tracking-widest shadow-lg hover:bg-zinc-800 transition-all"
          onClick={() => setShowCC(v => !v)}
        >
          {showCC ? "CC On" : "CC Off"}
        </button>
      )}

      {showCC && (
        <div className="mt-12 text-center z-20 max-w-md px-6">
          <p className={`text-sm italic mb-4 min-h-[1.5rem] transition-colors duration-300 ${state === 'listening' ? 'text-blue-400' : 'text-zinc-400'}`}>
            {state === "listening" && transcript ? `...${transcript}...` : null}
            {state === "thinking" ? "Thinking..." : null}
            {state === "speaking" && showTranscript && transcript ? `"${transcript}"` : null}
          </p>
          {audioError && (
            <div className="mb-4 text-red-500 text-xs font-bold">{audioError}</div>
          )}
          <div className="flex items-center justify-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${state === 'listening' ? 'bg-emerald-500 animate-ping' : 'bg-zinc-600'}`} />
            <p className="text-zinc-500 text-[10px] uppercase tracking-[0.4em] font-bold">{state}</p>
          </div>
        </div>
      )}

      <button onClick={handleReset} className="mt-10 px-10 py-3.5 rounded-full bg-white text-black text-[11px] font-black uppercase tracking-widest hover:bg-zinc-200">
        Reset Session
      </button>
    </div>
  )
}