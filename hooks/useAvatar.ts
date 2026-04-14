import { useEffect, useRef, useState, useCallback } from "react";

export function useAvatar(mode: "chat" | "voice" | "video", agentId: string) {
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [videoQueue, setVideoQueue] = useState<string[]>([]);
  const [audioQueue, setAudioQueue] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  
  const socketRef = useRef<WebSocket | null>(null);

  const resetSession = useCallback(() => {
    setMessages([]);
    setVideoQueue([]);
    setAudioQueue([]);
  }, []);

  const connect = useCallback((id: string) => {
    // 1. Clean up existing connection
    if (socketRef.current) {
        socketRef.current.close(1000, "Switching Agent");
    }

    // 2. Connect to your aggregator port (8080)
    const ws = new WebSocket(`ws://localhost:8080/ws/${mode}/${id}`);
    
    ws.onopen = () => {
      console.log(`✅ Connected: Agent ${id} (${mode} mode)`);
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      // Handle different event types from main.py
      if (data.event === "text") {
        setMessages((prev) => [...prev, { role: "ai", content: data.content }]);
      }
      
      if (data.event === "audio") {
        setAudioQueue((prev) => [...prev, data.url]);
      }
      
      if (data.event === "video") {
        setVideoQueue((prev) => [...prev, data.url]);
      }
    };

    ws.onclose = (e) => {
      setIsConnected(false);
      console.log(`❌ Disconnected: ${e.reason || "Server Closed"}`);
    };

    ws.onerror = (err) => console.error("WebSocket Error:", err);

    socketRef.current = ws;
  }, [mode]);

  // Handle Agent Switching
  useEffect(() => {
    resetSession();
    if (agentId) {
        connect(agentId);
    }
    
    return () => {
        if (socketRef.current) {
            socketRef.current.close(1000, "Unmounting");
        }
    };
  }, [connect, agentId, resetSession]); 

  const sendMessage = useCallback((text: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      // Optimistically update UI
      setMessages((prev) => [...prev, { role: "user", content: text }]);
      socketRef.current.send(JSON.stringify({ text }));
    } else {
      console.warn("⚠️ WebSocket not connected.");
    }
  }, []);

  const interrupt = useCallback(() => {
    // Immediate frontend wipe
    setVideoQueue([]); 
    setAudioQueue([]);
    
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ event: "interrupt" }));
    }
  }, []);

  return { 
    messages, 
    sendMessage, 
    videoQueue, 
    setVideoQueue, 
    audioQueue, 
    setAudioQueue, 
    interrupt,
    resetSession, // Returned for your Reset button
    isConnected 
  };
}