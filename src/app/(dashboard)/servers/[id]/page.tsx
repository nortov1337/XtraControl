"use client"

import { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { SystemInfoCard } from "@/components/servers/detail/system-info-card"
import { Terminal } from "@/components/servers/detail/terminal"
import { Monitoring } from "@/components/servers/detail/monitoring"
import { Processes } from "@/components/servers/detail/processes"
import { Services } from "@/components/servers/detail/services"
import { CommandHistory } from "@/components/servers/detail/command-history"
import { Files } from "@/components/servers/detail/files"
import { CommandModal } from "@/components/servers/command-modal"
import { SkeletonCard } from "@/components/ui/skeleton"
import { toast } from "sonner"
import {
  ArrowLeft,
  RefreshCw,
  Terminal as TerminalIcon,
  RotateCw,
  Power,
  Wifi,
  WifiOff,
  Loader2,
  Save,
  X,
  Activity,
  Cpu,
  Server,
  History,
  Folder,
} from "lucide-react"
import type { ServerFull } from "@/types/server"

type Tab = "overview" | "info" | "console" | "monitoring" | "processes" | "services" | "history" | "files"

export default function ServerDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [server, setServer] = useState<ServerFull | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [checking, setChecking] = useState(false)
  const [tab, setTab] = useState<Tab>("overview")
  const [commandModalOpen, setCommandModalOpen] = useState(false)

  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState("")
  const [editDescription, setEditDescription] = useState("")

  const fetchServer = useCallback(async () => {
    try {
      const res = await fetch(`/api/servers/${id}`)
      if (res.ok) {
        const data = await res.json()
        setServer(data)
        setEditName(data.name)
        setEditDescription(data.description ?? "")
      } else {
        router.push("/servers")
      }
    } catch {
      toast.error("Failed to load server")
    } finally {
      setLoading(false)
    }
  }, [id, router])

  useEffect(() => {
    fetchServer()
  }, [fetchServer])

  const handleCheck = async () => {
    setChecking(true)
    try {
      const res = await fetch(`/api/servers/${id}/check`, { method: "POST" })
      const data = await res.json()
      if (res.ok) {
        setServer((prev) => (prev ? { ...prev, status: data.status } : prev))
        toast.success(data.status === "online" ? "Server is online" : "Server is offline")
      } else {
        toast.error(data.error ?? "Failed to check connection")
      }
    } catch {
      toast.error("Failed to check connection")
    } finally {
      setChecking(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      const res = await fetch(`/api/servers/${id}/info`, { method: "POST" })
      const data = await res.json()
      if (res.ok) {
        setServer((prev) =>
          prev
            ? {
                ...prev,
                status: data.status,
                systemInfo: data.info,
                lastInfoUpdate: new Date().toISOString(),
              }
            : prev
        )
        toast.success("Server info updated")
      } else {
        toast.error(data.error ?? "Failed to refresh info")
      }
    } catch {
      toast.error("Failed to refresh info")
    } finally {
      setRefreshing(false)
    }
  }

  const handleReboot = async () => {
    if (!confirm("Are you sure you want to reboot this server?")) return
    try {
      const res = await fetch(`/api/servers/${id}/reboot`, { method: "POST" })
      if (res.ok) {
        setServer((prev) => (prev ? { ...prev, status: "offline" } : prev))
        toast.success("Reboot command sent")
      } else {
        const data = await res.json()
        toast.error(data.error ?? "Failed to reboot")
      }
    } catch {
      toast.error("Failed to reboot")
    }
  }

  const handleShutdown = async () => {
    if (!confirm("Are you sure you want to shut down this server?")) return
    try {
      const res = await fetch(`/api/servers/${id}/shutdown`, { method: "POST" })
      if (res.ok) {
        setServer((prev) => (prev ? { ...prev, status: "offline" } : prev))
        toast.success("Shutdown command sent")
      } else {
        const data = await res.json()
        toast.error(data.error ?? "Failed to shutdown")
      }
    } catch {
      toast.error("Failed to shutdown")
    }
  }

  const handleSaveInfo = async () => {
    try {
      const res = await fetch(`/api/servers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...server,
          name: editName,
          description: editDescription,
        }),
      })
      if (res.ok) {
        const updated = await res.json()
        setServer((prev) => (prev ? { ...prev, ...updated } : prev))
        setEditing(false)
        toast.success("Server info updated")
      } else {
        toast.error("Failed to update server")
      }
    } catch {
      toast.error("Failed to update server")
    }
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <Server className="h-3.5 w-3.5" /> },
    { id: "info", label: "Info", icon: <Server className="h-3.5 w-3.5" /> },
    { id: "console", label: "Console", icon: <TerminalIcon className="h-3.5 w-3.5" /> },
    { id: "monitoring", label: "Monitoring", icon: <Activity className="h-3.5 w-3.5" /> },
    { id: "processes", label: "Processes", icon: <Cpu className="h-3.5 w-3.5" /> },
    { id: "services", label: "Services", icon: <Server className="h-3.5 w-3.5" /> },
    { id: "history", label: "History", icon: <History className="h-3.5 w-3.5" /> },
    { id: "files", label: "Files", icon: <Folder className="h-3.5 w-3.5" /> },
  ]

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  if (!server) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p>Server not found</p>
        <Button variant="link" onClick={() => router.push("/servers")}>
          Back to servers
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4 flex-wrap"
      >
        <Button variant="ghost" size="icon" onClick={() => router.push("/servers")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight truncate">{server.name}</h1>
            <Badge
              variant={server.status === "online" ? "default" : "secondary"}
              className="gap-1 shrink-0"
            >
              {server.status === "online" ? (
                <Wifi className="h-3 w-3" />
              ) : (
                <WifiOff className="h-3 w-3" />
              )}
              {server.status === "online" ? "Online" : "Offline"}
            </Badge>
          </div>
          {server.description && (
            <p className="text-sm text-muted-foreground truncate">{server.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleCheck} disabled={checking}>
            {checking ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Wifi className="mr-1 h-3 w-3" />}
            Check
          </Button>
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
            {refreshing ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <RefreshCw className="mr-1 h-3 w-3" />}
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCommandModalOpen(true)}>
            <TerminalIcon className="mr-1 h-3 w-3" />
            Command
          </Button>
          <Button variant="outline" size="sm" onClick={handleReboot}>
            <RotateCw className="mr-1 h-3 w-3" />
            Reboot
          </Button>
          <Button variant="outline" size="sm" onClick={handleShutdown} className="text-destructive">
            <Power className="mr-1 h-3 w-3" />
            Shutdown
          </Button>
        </div>
      </motion.div>

      <div className="flex gap-1 rounded-lg border p-1 flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === t.id
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === "overview" && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {server.systemInfo ? (
              <SystemInfoCard info={server.systemInfo} />
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <RefreshCw className="h-10 w-10 mb-3 opacity-30" />
                  <p className="text-sm">No system information available</p>
                  <p className="text-xs mt-1">
                    Click &quot;Refresh&quot; to fetch server information.
                  </p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {tab === "info" && (
          <motion.div
            key="info"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="space-y-4 max-w-2xl"
          >
            {editing ? (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">Edit Server</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                      <X className="h-4 w-4 mr-1" />
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleSaveInfo}>
                      <Save className="h-4 w-4 mr-1" />
                      Save
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} rows={2} />
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">Server Details</CardTitle>
                  <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    Edit
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Name</p>
                      <p className="text-sm font-medium">{server.name}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-muted-foreground">Description</p>
                      <p className="text-sm">{server.description || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">SSH Port</p>
                      <p className="text-sm font-mono font-medium">{server.port}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Username</p>
                      <p className="text-sm font-mono font-medium">{server.username}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Auth Type</p>
                      <Badge variant={server.authType === "ssh-key" ? "default" : "secondary"}>
                        {server.authType === "ssh-key" ? "SSH Key" : "Password"}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <Badge
                        variant={server.status === "online" ? "default" : "secondary"}
                        className="gap-1 mt-0.5"
                      >
                        {server.status === "online" ? (
                          <Wifi className="h-3 w-3" />
                        ) : (
                          <WifiOff className="h-3 w-3" />
                        )}
                        {server.status === "online" ? "Online" : "Offline"}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">IP Address</p>
                      <p className="text-sm font-mono font-medium">{server.ip}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Created</p>
                      <p className="text-sm">{new Date(server.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Last Updated</p>
                      <p className="text-sm">{new Date(server.updatedAt).toLocaleDateString()}</p>
                    </div>
                    {server.lastSeen && (
                      <div>
                        <p className="text-xs text-muted-foreground">Last Seen</p>
                        <p className="text-sm">{new Date(server.lastSeen).toLocaleString()}</p>
                      </div>
                    )}
                    {server.lastInfoUpdate && (
                      <div>
                        <p className="text-xs text-muted-foreground">Last Info Update</p>
                        <p className="text-sm">{new Date(server.lastInfoUpdate).toLocaleString()}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {tab === "console" && (
          <motion.div
            key="console"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            <Terminal serverId={id} />
          </motion.div>
        )}

        {tab === "monitoring" && (
          <motion.div
            key="monitoring"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            <Monitoring serverId={id} />
          </motion.div>
        )}

        {tab === "processes" && (
          <motion.div
            key="processes"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            <Processes serverId={id} />
          </motion.div>
        )}

        {tab === "services" && (
          <motion.div
            key="services"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            <Services serverId={id} />
          </motion.div>
        )}

        {tab === "history" && (
          <motion.div
            key="history"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            <CommandHistory serverId={id} />
          </motion.div>
        )}

        {tab === "files" && (
          <motion.div
            key="files"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            <Files serverId={id} />
          </motion.div>
        )}
      </AnimatePresence>

      <CommandModal
        open={commandModalOpen}
        onOpenChange={setCommandModalOpen}
        serverId={id}
      />
    </div>
  )
}
