"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { ServerTable } from "@/components/servers/server-table"
import { ServerModal } from "@/components/servers/server-modal"
import { CommandModal } from "@/components/servers/command-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { motion, AnimatePresence } from "framer-motion"
import { Loader2, Terminal, Wifi, RefreshCw, RotateCw, Power, CheckCircle2, XCircle, Clock } from "lucide-react"
import type { ServerFull } from "@/types/server"

interface BatchResult {
  serverId: string
  serverName: string
  status: string
  duration: number
  result: string
  error?: string
}

export default function ServersPage() {
  const [servers, setServers] = useState<ServerFull[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingServer, setEditingServer] = useState<ServerFull | null>(null)
  const [commandServerId, setCommandServerId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [batchAction, setBatchAction] = useState<string | null>(null)
  const [batchCommand, setBatchCommand] = useState("")
  const [batchRunning, setBatchRunning] = useState(false)
  const [batchResults, setBatchResults] = useState<BatchResult[]>([])
  const [batchModalOpen, setBatchModalOpen] = useState(false)
  const router = useRouter()

  const fetchServers = useCallback(async () => {
    try {
      const res = await fetch("/api/servers")
      if (res.ok) {
        setServers(await res.json())
      }
    } catch {
      toast.error("Failed to load servers")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchServers()
  }, [fetchServers])

  const handleAdd = () => {
    setEditingServer(null)
    setModalOpen(true)
  }

  const handleEdit = (id: string) => {
    const server = servers.find((s) => s.id === id)
    if (server) {
      setEditingServer(server)
      setModalOpen(true)
    }
  }

  const handleDelete = async (id: string) => {
    const server = servers.find((s) => s.id === id)
    if (!server) return
    if (!confirm(`Delete "${server.name}"? This action cannot be undone.`)) return

    try {
      const res = await fetch(`/api/servers/${id}`, { method: "DELETE" })
      if (res.ok) {
        setServers((prev) => prev.filter((s) => s.id !== id))
        toast.success("Server deleted")
      } else {
        toast.error("Failed to delete server")
      }
    } catch {
      toast.error("Failed to delete server")
    }
  }

  const handleCheck = async (id: string) => {
    const server = servers.find((s) => s.id === id)
    if (!server) return

    toast.promise(
      fetch(`/api/servers/${id}/check`, { method: "POST" }).then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error ?? "Check failed")
        setServers((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status: data.status } : s))
        )
        return data.status === "online" ? "Server is online" : "Server is offline"
      }),
      {
        loading: "Checking connection...",
        success: (msg) => msg,
        error: (err) => err.message,
      }
    )
  }

  const handleRefresh = async (id: string) => {
    const server = servers.find((s) => s.id === id)
    if (!server) return

    toast.promise(
      fetch(`/api/servers/${id}/info`, { method: "POST" }).then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error ?? "Refresh failed")
        setServers((prev) =>
          prev.map((s) =>
            s.id === id
              ? {
                  ...s,
                  status: data.status,
                  systemInfo: data.info,
                  lastInfoUpdate: new Date().toISOString(),
                }
              : s
          )
        )
        return "Server info updated"
      }),
      {
        loading: "Refreshing server info...",
        success: (msg) => msg,
        error: (err) => err.message,
      }
    )
  }

  const handleReboot = async (id: string) => {
    const server = servers.find((s) => s.id === id)
    if (!server) return
    if (!confirm(`Reboot "${server.name}"?`)) return

    toast.promise(
      fetch(`/api/servers/${id}/reboot`, { method: "POST" }).then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error ?? "Reboot failed")
        setServers((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status: "offline" } : s))
        )
        return "Reboot command sent"
      }),
      {
        loading: "Sending reboot command...",
        success: (msg) => msg,
        error: (err) => err.message,
      }
    )
  }

  const handleShutdown = async (id: string) => {
    const server = servers.find((s) => s.id === id)
    if (!server) return
    if (!confirm(`Shutdown "${server.name}"?`)) return

    toast.promise(
      fetch(`/api/servers/${id}/shutdown`, { method: "POST" }).then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error ?? "Shutdown failed")
        setServers((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status: "offline" } : s))
        )
        return "Shutdown command sent"
      }),
      {
        loading: "Sending shutdown command...",
        success: (msg) => msg,
        error: (err) => err.message,
      }
    )
  }

  const handleSubmit = async (data: {
    name: string
    description: string
    ip: string
    port: number
    username: string
    authType: string
    password: string
    sshKey: string
  }) => {
    const url = editingServer ? `/api/servers/${editingServer.id}` : "/api/servers"
    const method = editingServer ? "PUT" : "POST"

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error ?? "Failed to save server")
    }

    const saved = await res.json()
    if (editingServer) {
      setServers((prev) =>
        prev.map((s) => (s.id === saved.id ? { ...s, ...saved } : s))
      )
      toast.success("Server updated")
    } else {
      setServers((prev) => [saved, ...prev])
      toast.success("Server added")
    }
    setModalOpen(false)
  }

  const handleBatchAction = async (action: string) => {
    if (action === "command" && !batchCommand.trim()) {
      toast.error("Please enter a command")
      return
    }
    setBatchRunning(true)
    setBatchResults([])
    setBatchModalOpen(true)

    try {
      const res = await fetch("/api/servers/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          serverIds: Array.from(selectedIds),
          command: action === "command" ? batchCommand : undefined,
        }),
      })
      if (!res.ok) { toast.error("Batch action failed"); return }
      const data = await res.json()
      setBatchResults(data.results)

      if (action === "check" || action === "refresh") {
        fetchServers()
      }
      if (["reboot", "shutdown"].includes(action)) {
        setServers((prev) =>
          prev.map((s) =>
            selectedIds.has(s.id) ? { ...s, status: "offline" } : s
          )
        )
      }
      toast.success(`Batch ${action} completed`)
    } catch {
      toast.error("Batch action failed")
    } finally {
      setBatchRunning(false)
      setBatchAction(null)
      setBatchCommand("")
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(servers.map((s) => s.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    const next = new Set(selectedIds)
    if (checked) next.add(id)
    else next.delete(id)
    setSelectedIds(next)
  }

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-2xl font-bold tracking-tight">Servers</h1>
        <p className="text-muted-foreground">Manage your server infrastructure</p>
      </motion.div>

      {selectedIds.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border bg-muted/30 p-3"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm font-medium">
              {selectedIds.size} server{selectedIds.size !== 1 ? "s" : ""} selected
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => { setBatchAction("command"); setBatchModalOpen(true) }}>
                <Terminal className="mr-1 h-3 w-3" />
                Command
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleBatchAction("check")}>
                <Wifi className="mr-1 h-3 w-3" />
                Check
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleBatchAction("refresh")}>
                <RefreshCw className="mr-1 h-3 w-3" />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleBatchAction("reboot")}>
                <RotateCw className="mr-1 h-3 w-3" />
                Reboot
              </Button>
              <Button variant="outline" size="sm" className="text-destructive" onClick={() => handleBatchAction("shutdown")}>
                <Power className="mr-1 h-3 w-3" />
                Shutdown
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
                Clear
              </Button>
            </div>
          </div>
        </motion.div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
        </div>
      ) : (
        <ServerTable
          servers={servers}
          selectedIds={selectedIds}
          onSelectAll={handleSelectAll}
          onSelectOne={handleSelectOne}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onAdd={handleAdd}
          onOpen={(id) => router.push(`/servers/${id}`)}
          onCheck={handleCheck}
          onRefresh={handleRefresh}
          onCommand={(id) => setCommandServerId(id)}
          onReboot={handleReboot}
          onShutdown={handleShutdown}
        />
      )}

      <ServerModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        server={editingServer}
        onSubmit={handleSubmit}
      />

      <CommandModal
        open={!!commandServerId}
        onOpenChange={(open) => {
          if (!open) setCommandServerId(null)
        }}
        serverId={commandServerId ?? ""}
      />

      <Dialog open={batchModalOpen} onOpenChange={(o) => { if (!o) { setBatchModalOpen(false); setBatchResults([]) } }}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              {batchRunning ? "Running Batch Action..." : "Batch Results"}
            </DialogTitle>
            <DialogDescription>
              {batchAction === "command" ? (
                <span className="mt-2 block">
                  <Input
                    placeholder="Enter command to execute..."
                    value={batchCommand}
                    onChange={(e) => setBatchCommand(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleBatchAction("command")}
                  />
                </span>
              ) : batchRunning ? (
                "Please wait..."
              ) : (
                "Batch action completed"
              )}
            </DialogDescription>
          </DialogHeader>

          {batchAction === "command" && !batchRunning && batchResults.length === 0 && (
            <div className="flex justify-end">
              <Button onClick={() => handleBatchAction("command")} disabled={!batchCommand.trim()}>
                <Terminal className="mr-1 h-4 w-4" />
                Execute
              </Button>
            </div>
          )}

          {batchResults.length > 0 && (
            <div className="rounded-lg border overflow-auto max-h-96">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="text-left font-medium px-3 py-2">Server</th>
                    <th className="text-center font-medium px-3 py-2">Status</th>
                    <th className="text-right font-medium px-3 py-2">Duration</th>
                    <th className="text-left font-medium px-3 py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {batchResults.map((r) => (
                    <tr key={r.serverId} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="px-3 py-2 font-medium">{r.serverName}</td>
                      <td className="px-3 py-2 text-center">
                        {r.status === "online" || r.status === "success" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 mx-auto" />
                        ) : r.status === "error" ? (
                          <XCircle className="h-4 w-4 text-destructive mx-auto" />
                        ) : (
                          <Clock className="h-4 w-4 text-muted-foreground mx-auto" />
                        )}
                      </td>
                      <td className="px-3 py-2 text-right text-xs tabular-nums text-muted-foreground">
                        {r.duration}ms
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground max-w-[200px] truncate">
                        {r.error ? (
                          <span className="text-destructive">{r.error}</span>
                        ) : (
                          r.result
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {batchRunning && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
