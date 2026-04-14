"use client"

import { useEffect, useRef, useState } from "react"
import { useAvatar } from "@/hooks/useAvatar"

// Define the Props interface
interface ChatTabProps {
  agentId: string;
}

export default function ChatTab({ agentId }: ChatTabProps) { // Receive agentId
  const [input, setInput] = useState("")
  const bottomRef = useRef<HTMLDivElement>(null)

  // Pass agentId to your hook so the WebSocket URL becomes /ws/chat/yamini, etc.
  const { messages, sendMessage } = useAvatar("chat", agentId); 

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSend = () => {
    if (!input.trim()) return
    sendMessage(input)
    setInput("")
  }

  return (
    <div className="flex flex-col h-[600px] bg-zinc-950/50">
      {/* Header Indicator (Optional but recommended for UX) */}
      <div className="px-8 py-3 border-b border-zinc-900 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
            Active Agent: {agentId}
          </span>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-hide">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}
          >
            <div
              className={`max-w-[80%] px-5 py-3.5 rounded-2xl text-[14px] leading-relaxed shadow-sm
                ${m.role === "user"
                  ? "bg-white text-black font-medium rounded-tr-sm"
                  : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-tl-sm backdrop-blur-md"
                }`}
            >
              {/* Added: Role label for AI for better persona feel */}
              {m.role === "ai" && (
                <div className="text-[10px] uppercase font-black text-zinc-500 mb-1 tracking-tighter">
                  {agentId}
                </div>
              )}
              {m.content}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 pt-0">
        <div className="relative flex items-center group">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={`Message ${agentId}...`}
            className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl pl-6 pr-24 py-4 text-sm outline-none focus:border-zinc-600 transition-colors"
          />
          
          <div className="absolute right-2 flex gap-2">
            <button
              onClick={handleSend}
              className="px-4 py-2 rounded-xl bg-zinc-100 text-black text-xs font-bold hover:bg-white transition-colors uppercase tracking-tight"
            >
              Send
            </button>
          </div>
        </div>
        <p className="text-[10px] text-center text-zinc-600 mt-4 uppercase tracking-[0.2em] font-medium">
          Context: {agentId === 'komali' ? 'Python Interview Mode' : 'Standard Assistant'} • 12.4ms Latency
        </p>
      </div>
    </div>
  )
}