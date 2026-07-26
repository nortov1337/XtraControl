"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { motion } from "framer-motion"
import { Users, Server, Activity, Terminal, Wifi, WifiOff, ShieldAlert, Clock, UserPlus } from "lucide-react"

interface AdminStats {
  totalUsers: number
  totalServers: number
  onlineServers: number
  offlineServers: number
  onlineUsers: number
  totalCommands: number
  recentUsers: { id: string; name: string | null; email: string; createdAt: string }[]
  recentLogs: { id: string; action: string; details: string | null; createdAt: string; user: { name: string | null; email: string } | null }[]
}

const actionLabels: Record<string, { label: string; color: string }> = {
  registration: { label: "Registration", color: "bg-emerald-500/10 text-emerald-600" },
  login: { label: "Login", color: "bg-blue-500/10 text-blue-600" },
  role_change: { label: "Role Change", color: "bg-amber-500/10 text-amber-600" },
  user_delete: { label: "User Delete", color: "bg-red-500/10 text-red-600" },
  user_ban: { label: "User Ban", color: "bg-red-500/10 text-red-600" },
  user_unban: { label: "User Unban", color: "bg-emerald-500/10 text-emerald-600" },
  server_delete: { label: "Server Delete", color: "bg-red-500/10 text-red-600" },
  server_update: { label: "Server Update", color: "bg-blue-500/10 text-blue-600" },
  settings_update: { label: "Settings Update", color: "bg-violet-500/10 text-violet-600" },
}

function statCard(title: string, value: string | number, icon: React.ReactNode, delay: number) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay }}
    >
      <Card className="group hover:shadow-lg hover:shadow-foreground/5 transition-all duration-300">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
            <div className="text-muted-foreground/60">{icon}</div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold tabular-nums">{value}</p>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => { if (r.status === 403) { setForbidden(true); return null }; if (!r.ok) throw Error(); return r.json() })
      .then((data) => { if (data) setStats(data) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (forbidden) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <ShieldAlert className="h-12 w-12 mb-4 opacity-30" />
        <h2 className="text-lg font-medium">Access Denied</h2>
        <p className="text-sm mt-1">You do not have permission to access this page.</p>
      </div>
    )
  }

  if (loading) return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i}><CardHeader className="pb-2"><Skeleton className="h-4 w-20" /></CardHeader><CardContent><Skeleton className="h-8 w-12" /></CardContent></Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader><Skeleton className="h-5 w-32" /></CardHeader><CardContent className="space-y-3">{Array.from({ length: 4 }).map((_, i) => (<div key={i} className="flex items-center gap-3"><Skeleton className="h-4 w-32" /><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-16 ml-auto" /></div>))}</CardContent></Card>
        <Card><CardHeader><Skeleton className="h-5 w-32" /></CardHeader><CardContent className="space-y-3">{Array.from({ length: 4 }).map((_, i) => (<div key={i} className="flex items-center gap-3"><Skeleton className="h-5 w-20" /><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-20 ml-auto" /></div>))}</CardContent></Card>
      </div>
    </div>
  )

  if (!stats) return null

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold tracking-tight">Administration</h1>
        <p className="text-muted-foreground">Panel overview and management</p>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCard("Total Users", stats.totalUsers, <Users className="h-5 w-5" />, 0)}
        {statCard("Total Servers", stats.totalServers, <Server className="h-5 w-5" />, 0.05)}
        {statCard("Online Servers", stats.onlineServers, <Wifi className="h-5 w-5 text-emerald-500" />, 0.1)}
        {statCard("Offline Servers", stats.offlineServers, <WifiOff className="h-5 w-5 text-muted-foreground" />, 0.15)}
        {statCard("Online Users", stats.onlineUsers, <Activity className="h-5 w-5" />, 0.2)}
        {statCard("Commands", stats.totalCommands, <Terminal className="h-5 w-5" />, 0.25)}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Users</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {stats.recentUsers.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-muted-foreground">
                <Users className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">No users registered yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {stats.recentUsers.map((u, i) => (
                  <motion.div
                    key={u.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center justify-between py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{u.name ?? "Unnamed"}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Clock className="h-3 w-3 text-muted-foreground/50" />
                      <span className="text-xs text-muted-foreground tabular-nums">{new Date(u.createdAt).toLocaleDateString()}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Activity</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {stats.recentLogs.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-muted-foreground">
                <Activity className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">No activity yet</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-auto">
                {stats.recentLogs.map((log, i) => {
                  const cfg = actionLabels[log.action] ?? { label: log.action, color: "bg-muted text-muted-foreground" }
                  return (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className="flex items-center gap-3 py-1.5"
                    >
                      <Badge variant="outline" className={`shrink-0 ${cfg.color}`}>{cfg.label}</Badge>
                      <p className="text-xs text-muted-foreground truncate flex-1 min-w-0">{log.details ?? log.user?.email ?? "System"}</p>
                      <span className="text-xs text-muted-foreground/60 tabular-nums shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
