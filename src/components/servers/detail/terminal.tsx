"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Terminal as XTerm } from "@xterm/xterm"
import { FitAddon } from "@xterm/addon-fit"
import { WebLinksAddon } from "@xterm/addon-web-links"
import "@xterm/xterm/css/xterm.css"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Loader2, Maximize2, Minimize2, Trash2, Wifi, WifiOff } from "lucide-react"
import { cn } from "@/lib/utils"

interface TerminalProps {
  serverId: string
}

export function Terminal({ serverId }: TerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null)
  const xtermRef = useRef<XTerm | null>(null)
  const fitAddonRef = useRef<FitAddon | null>(null)
  const eventSourceRef = useRef<EventSource | null>(null)
  const sessionIdRef = useRef<string | null>(null)
  const connectingRef = useRef(false)
  const [connected, setConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  const connect = useCallback(async () => {
    if (connectingRef.current) return
    connectingRef.current = true
    setConnecting(true)

    try {
      const res = await fetch(`/api/servers/${serverId}/terminal/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cols: xtermRef.current?.cols ?? 80,
          rows: xtermRef.current?.rows ?? 24,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? "Connection failed")
      }

      const { sessionId: sid } = await res.json()
      sessionIdRef.current = sid
      setConnected(true)

      const es = new EventSource(
        `/api/servers/${serverId}/terminal/output?sessionId=${sid}`
      )
      eventSourceRef.current = es

      es.onmessage = (event) => {
        try {
          const { data } = JSON.parse(event.data)
          if (data) {
            const decoded = atob(data)
            xtermRef.current?.write(decoded)
          }
        } catch {
          // ignore parse errors
        }
      }

      es.onerror = () => {
        setConnected(false)
        es.close()
      }
    } catch {
      setConnected(false)
    } finally {
      connectingRef.current = false
      setConnecting(false)
    }
  }, [serverId])

  const disconnect = useCallback(async () => {
    const sid = sessionIdRef.current
    if (sid) {
      await fetch(`/api/servers/${serverId}/terminal/disconnect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sid }),
      })
    }
    eventSourceRef.current?.close()
    eventSourceRef.current = null
    sessionIdRef.current = null
    setConnected(false)
  }, [serverId])

  // Reads the current session id from a ref: the xterm "onData" handler is
  // registered once on mount, so a state-based closure would stay stuck with
  // sessionId = null and never forward keyboard input to the server.
  const sendInput = useCallback(
    async (input: string) => {
      const sid = sessionIdRef.current
      if (!sid) return
      await fetch(`/api/servers/${serverId}/terminal/input`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sid, input }),
      })
    },
    [serverId]
  )

  const clearConsole = useCallback(() => {
    xtermRef.current?.clear()
  }, [])

  useEffect(() => {
    if (!terminalRef.current || xtermRef.current) return

    const term = new XTerm({
      cursorBlink: true,
      cursorStyle: "block",
      fontSize: 13,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: "#0a0a0a",
        foreground: "#f0f0f0",
        cursor: "#f0f0f0",
        selectionBackground: "#ffffff33",
        black: "#000000",
        red: "#e06c75",
        green: "#98c379",
        yellow: "#d19a66",
        blue: "#61afef",
        magenta: "#c678dd",
        cyan: "#56b6c2",
        white: "#abb2bf",
        brightBlack: "#5c6370",
        brightRed: "#e06c75",
        brightGreen: "#98c379",
        brightYellow: "#d19a66",
        brightBlue: "#61afef",
        brightMagenta: "#c678dd",
        brightCyan: "#56b6c2",
        brightWhite: "#ffffff",
      },
      allowTransparency: true,
    })

    const fitAddon = new FitAddon()
    term.loadAddon(fitAddon)
    term.loadAddon(new WebLinksAddon())
    fitAddonRef.current = fitAddon

    term.open(terminalRef.current)
    term.focus()

    term.onData((data) => {
      sendInput(data)
    })

    xtermRef.current = term

    const resizeObserver = new ResizeObserver(() => {
      setTimeout(() => fitAddon.fit(), 50)
    })
    resizeObserver.observe(terminalRef.current)

    return () => {
      resizeObserver.disconnect()
      term.dispose()
      xtermRef.current = null
    }
  }, [sendInput])

  useEffect(() => {
    if (fitAddonRef.current) {
      setTimeout(() => fitAddonRef.current?.fit(), 100)
    }
  }, [fullscreen])

  return (
    <div className={cn("flex flex-col", fullscreen && "fixed inset-0 z-50 bg-black")}>
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-2">
        <div className="flex items-center gap-3">
          {connected ? (
            <Badge variant="default" className="gap-1 bg-emerald-600 text-xs">
              <Wifi className="h-3 w-3" />
              Connected
            </Badge>
          ) : (
            <Badge variant="secondary" className="gap-1 text-xs">
              <WifiOff className="h-3 w-3" />
              Disconnected
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-zinc-400 hover:text-white"
            onClick={clearConsole}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-zinc-400 hover:text-white"
            onClick={() => setFullscreen(!fullscreen)}
          >
            {fullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>
          {connected ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-zinc-400 hover:text-red-400"
              onClick={disconnect}
            >
              Disconnect
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-zinc-400 hover:text-emerald-400"
              onClick={connect}
              disabled={connecting}
            >
              {connecting ? (
                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
              ) : null}
              Connect
            </Button>
          )}
        </div>
      </div>
      <div
        ref={terminalRef}
        className={cn(
          "h-[400px]",
          fullscreen && "flex-1 h-auto"
        )}
      />
    </div>
  )
}
