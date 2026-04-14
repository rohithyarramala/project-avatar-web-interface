"use client"

import { useState } from "react"
import ChatTab from "@/components/ChatTab"
import VoiceTab from "@/components/VoiceTab"
import VideoTab from "@/components/VideoTab"

export default function Home() {
  const [tab, setTab] = useState<"chat" | "voice" | "video">("chat")


  const AGENTS = [
  { id: "yamini", name: "Yamini", role: "Personal Assistant", desc: "Daily routine & notes" },
  { id: "komali", name: "Komali", role: "Python Interviewer", desc: "Technical screening" },
  { id: "divya", name: "Divya", role: "Support Team", desc: "Project Avatar expert" },
]

  const [activeAgent, setActiveAgent] = useState(AGENTS[0])
  return (
    <main className="relative min-h-screen bg-black text-white selection:bg-white/30" suppressHydrationWarning>
      {/* GRID OVERLAY: Light grids pattern with a radial mask */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage: `linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
            maskImage: 'radial-gradient(ellipse 60% 50% at 50% 0%, #000 20%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 60% 50% at 50% 0%, #000 20%, transparent 100%)'
          }}
        />
      </div>

      <div className="relative z-10">
        {/* HERO / PRODUCT */}
        <section className="max-w-6xl mx-auto px-6 pt-32 pb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-800 bg-zinc-900/50 text-xs text-zinc-400 mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Now in Private Beta
          </div>

          <h1 className="text-6xl font-bold tracking-tighter bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent">
            AVATAR — <br />Realtime AI Assistant
          </h1>
          <p className="mt-6 text-lg text-zinc-400 max-w-2xl leading-relaxed">
            Ultra-low latency chat and voice interaction powered by local LLMs.
            Built for live demos, product showcases, and next-gen assistants.
          </p>

          {/* Tabs */}
          {/* <div className="mt-12 flex p-1.5 bg-zinc-900/50 border border-zinc-800 rounded-2xl w-fit backdrop-blur-sm gap-2">
            {["chat", "voice", "video"].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t as any)}
                className={`px-8 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                  ${tab === t
                    ? "bg-white text-black shadow-lg shadow-white/5"
                    : "text-zinc-500 hover:text-white"
                  }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div> */}

          <div className="mt-12 w-full flex flex-wrap items-center gap-4 justify-between">
            {/* Tab Switcher */}
            <div className="flex p-1.5 bg-zinc-900/50 border border-zinc-800 rounded-2xl w-fit backdrop-blur-sm gap-2">
              {["chat", "voice", "video"].map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t as any)}
                  className={`px-8 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                    ${tab === t ? "bg-white text-black" : "text-zinc-500 hover:text-white"}`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            {/* Agent Dropdown */}
            <div className="relative group/select">
               <select 
                value={activeAgent.id}
                onChange={(e) => setActiveAgent(AGENTS.find(a => a.id === e.target.value)!)}
                className="appearance-none bg-zinc-900/50 border border-zinc-800 text-white px-6 py-3.5 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 ring-white/10 cursor-pointer pr-12 hover:border-zinc-700 transition-all"
               >
                 {AGENTS.map(agent => (
                   <option key={agent.id} value={agent.id} className="bg-zinc-950 text-white">
                     Agent: {agent.name} ({agent.role})
                   </option>
                 ))}
               </select>
               <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500 text-[10px]">▼</div>
            </div>

          </div>
          
        </section>

        {/* CONTENT */}
        <section className="max-w-6xl mx-auto px-6 pb-20">
          <div className="relative group">
            {/* Glow Effect behind the card */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-zinc-800 to-zinc-700 rounded-[2rem] opacity-20 blur-xl group-hover:opacity-30 transition duration-500" />

            <div className="relative rounded-[2rem] border border-zinc-800 bg-zinc-950/80 backdrop-blur-xl shadow-2xl overflow-hidden min-h-[500px]">
              <div className="p-1 border-b border-zinc-800 bg-zinc-900/30 flex items-center gap-2 px-6 py-4">
                <div className="flex gap-2">
                  {/* Close */}
                  <div className="w-3 h-3 rounded-full bg-[#ff5f57] border border-[#e0443e] group-hover:shadow-[0_0_5px_rgba(255,95,87,0.5)] transition-shadow" />
                  {/* Minimize */}
                  <div className="w-3 h-3 rounded-full bg-[#febc2e] border border-[#d8a024] group-hover:shadow-[0_0_5px_rgba(254,188,46,0.5)] transition-shadow" />
                  {/* Maximize */}
                  <div className="w-3 h-3 rounded-full bg-[#28c840] border border-[#1aab29] group-hover:shadow-[0_0_5px_rgba(40,200,64,0.5)] transition-shadow" />
                </div>
                <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold ml-4">
                  Interface v1.0.4
                </span>
              </div>
              
              <div className="p-8">
                {tab === "chat" && <ChatTab agentId={activeAgent.id} />}
                {tab === "voice" && <VoiceTab agentId={activeAgent.id} />}
                {tab === "video" && <VideoTab agentId={activeAgent.id} />}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}