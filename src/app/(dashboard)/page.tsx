"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Server,
  Wifi,
  WifiOff,
  AlertTriangle,
  Cpu,
  MemoryStick,
  Terminal,
  Clock,
} from "lucide-react"
import { StatCard } from "@/components/dashboard/stat-card"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { SkeletonCard } from "@/components/ui/skeleton"
import { ServerModal } from "@/components/servers/server-modal"
import { toast } from "sonner"
import { motion } from "framer-motion"
import type { DashboardStats, ActivityLog, ServerFull } from "@/types/server"

export default function DashboardPage() {
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard")
      if (res.ok) {
        const data = await res.json()
        setStats(data)
        setActivities(data.recentActivity ?? [])
      }
    } catch {
      toast.error("Failed to load dashboard data")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  const handleCheckAll = async () => {
    try {
      const res = await fetch("/api/servers")
      if (!res.ok) return
      const servers: ServerFull[] = await res.json()

      for (const server of servers) {
        toast.promise(
          fetch(`/api/servers/${server.id}/check`, { method: "POST" }).then(
            (r) => r.json()
          ),
          {
            loading: `Checking ${server.name}...`,
            success: (data) =>
              `${server.name}: ${data.status === "online" ? "Online" : "Offline"}`,
            error: `${server.name}: Check failed`,
          }
        )
      }

      setTimeout(() => fetchDashboard(), 2000)
    } catch {
      toast.error("Failed to check servers")
    }
  }

  const handleRefreshAll = async () => {
    try {
      const res = await fetch("/api/servers")
      if (!res.ok) return
      const servers: ServerFull[] = await res.json()

      for (const server of servers) {
        toast.promise(
          fetch(`/api/servers/${server.id}/info`, { method: "POST" }).then(
            (r) => r.json()
          ),
          {
            loading: `Refreshing ${server.name}...`,
            success: () => `${server.name}: Info updated`,
            error: `${server.name}: Refresh failed`,
          }
        )
      }

      setTimeout(() => fetchDashboard(), 2000)
    } catch {
      toast.error("Failed to refresh servers")
    }
  }

  const handleAddServer = async (data: {
    name: string
    description: string
    ip: string
    port: number
    username: string
    authType: string
    password: string
    sshKey: string
  }) => {
    const res = await fetch("/api/servers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error ?? "Failed to create server")
    }

    toast.success("Server added")
    setModalOpen(false)
    fetchDashboard()
  }

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your infrastructure</p>
      </motion.div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Servers"
            value={stats?.totalServers ?? 0}
            icon={Server}
          />
          <StatCard
            title="Online"
            value={stats?.onlineCount ?? 0}
            icon={Wifi}
            trend={
              stats
                ? {
                    value: `${stats.totalServers > 0 ? Math.round((stats.onlineCount / stats.totalServers) * 100) : 0}%`,
                    positive: true,
                  }
                : undefined
            }
          />
          <StatCard
            title="Offline"
            value={stats?.offlineCount ?? 0}
            icon={WifiOff}
            trend={
              stats && stats.offlineCount > 0
                ? { value: "Needs attention", positive: false }
                : undefined
            }
          />
          <StatCard
            title="Unreachable"
            value={
              stats
                ? stats.totalServers - stats.onlineCount - stats.offlineCount
                : 0
            }
            icon={AlertTriangle}
          />
          <StatCard
            title="Avg CPU"
            value={stats ? `${stats.avgCpu}%` : "—"}
            icon={Cpu}
          />
          <StatCard
            title="Avg RAM"
            value={stats ? `${stats.avgRam}%` : "—"}
            icon={MemoryStick}
          />
          <StatCard
            title="Last Command"
            value={stats?.lastCommand ? stats.lastCommand.substring(0, 40) : "—"}
            icon={Terminal}
          />
          <StatCard
            title="Last Connection"
            value={
              stats?.lastSeen
                ? new Date(stats.lastSeen).toLocaleDateString()
                : "—"
            }
            icon={Clock}
          />
        </div>
      )}

      {!loading && stats?.totalServers === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-muted-foreground"
        >
          <Server className="h-12 w-12 mb-4 opacity-30" />
          <h3 className="text-lg font-medium">No servers yet</h3>
          <p className="text-sm mt-1 mb-4">
            Add your first server to get started.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Server className="h-4 w-4" />
            Add Server
          </button>
        </motion.div>
      ) : (
        <QuickActions
          onAddServer={() => setModalOpen(true)}
          onCheckAll={handleCheckAll}
          onRefreshAll={handleRefreshAll}
        />
      )}

      <ActivityFeed activities={activities} />

      <ServerModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSubmit={handleAddServer}
      />
    </div>
  )
}
