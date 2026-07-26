"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { motion } from "framer-motion"
import { Search, ShieldAlert, ArrowUpDown, Activity } from "lucide-react"

interface SystemLogEntry {
  id: string
  action: string
  details: string | null
  createdAt: string
  user: { name: string | null; email: string } | null
}

type SortKey = "action" | "createdAt"

const actionConfig: Record<string, { label: string; color: string }> = {
  registration: { label: "Registration", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  login: { label: "Login", color: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  role_change: { label: "Role Change", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  user_ban: { label: "Ban", color: "bg-red-500/10 text-red-600 border-red-500/20" },
  user_unban: { label: "Unban", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  user_delete: { label: "User Delete", color: "bg-red-500/10 text-red-600 border-red-500/20" },
  server_delete: { label: "Server Delete", color: "bg-red-500/10 text-red-600 border-red-500/20" },
  server_update: { label: "Server Update", color: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  settings_update: { label: "Settings", color: "bg-violet-500/10 text-violet-600 border-violet-500/20" },
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<SystemLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [actionFilter, setActionFilter] = useState("")
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [currentUserRole, setCurrentUserRole] = useState("user")
  const [sort, setSort] = useState<SortKey>("createdAt")
  const [order, setOrder] = useState<"asc" | "desc">("desc")

  useEffect(() => {
    fetch("/api/user/me").then(r => r.ok ? r.json() : null).then(d => { if (d?.role) setCurrentUserRole(d.role) }).catch(() => {})
  }, [])

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), sort, order })
      if (search) params.set("search", search)
      if (actionFilter) params.set("action", actionFilter)
      const res = await fetch(`/api/admin/logs?${params}`)
      if (!res.ok) throw Error()
      const data = await res.json()
      setLogs(data.items)
      setTotal(data.total)
    } catch {} finally { setLoading(false) }
  }, [search, actionFilter, page, sort, order])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const toggleSort = (key: SortKey) => {
    if (sort === key) { setOrder(order === "asc" ? "desc" : "asc") }
    else { setSort(key); setOrder("asc") }
    setPage(1)
  }

  const totalPages = Math.ceil(total / 30)

  if (currentUserRole !== "admin") {
    return <div className="flex flex-col items-center justify-center py-20 text-muted-foreground"><ShieldAlert className="h-12 w-12 mb-4 opacity-30" /><h2 className="text-lg font-medium">Access Denied</h2></div>
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold tracking-tight">System Logs</h1>
        <p className="text-muted-foreground">Complete system activity log</p>
      </motion.div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search logs..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="pl-9 h-9" />
        </div>
        <div className="w-44">
          <Select value={actionFilter} onValueChange={(v) => { if (v) { setActionFilter(v === "all" ? "" : v); setPage(1) } }}>
            <SelectTrigger className="h-9"><SelectValue placeholder="All actions" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              <SelectItem value="registration">Registration</SelectItem>
              <SelectItem value="login">Login</SelectItem>
              <SelectItem value="role_change">Role Change</SelectItem>
              <SelectItem value="user_ban">User Ban</SelectItem>
              <SelectItem value="user_unban">User Unban</SelectItem>
              <SelectItem value="user_delete">User Delete</SelectItem>
              <SelectItem value="server_delete">Server Delete</SelectItem>
              <SelectItem value="server_update">Server Update</SelectItem>
              <SelectItem value="settings_update">Settings Update</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">{total} entries</p>
      </div>

      <Card>
        {loading ? (
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 8 }).map((_, i) => (<div key={i} className="flex items-center gap-4"><Skeleton className="h-5 w-24" /><Skeleton className="h-4 w-48 flex-1" /><Skeleton className="h-4 w-32" /><Skeleton className="h-4 w-28" /></div>))}
          </CardContent>
        ) : (
          <div className="max-h-[600px] overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left font-medium px-4 py-3">
                    <button className="inline-flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => toggleSort("action")}>
                      Action <ArrowUpDown className={`h-3 w-3 ${sort === "action" ? "text-foreground" : "opacity-30"}`} />
                    </button>
                  </th>
                  <th className="text-left font-medium px-4 py-3">Details</th>
                  <th className="text-left font-medium px-4 py-3">User</th>
                  <th className="text-right font-medium px-4 py-3">
                    <button className="inline-flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => toggleSort("createdAt")}>
                      Date <ArrowUpDown className={`h-3 w-3 ${sort === "createdAt" ? "text-foreground" : "opacity-30"}`} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr><td colSpan={4} className="py-16 text-center text-muted-foreground"><Activity className="h-8 w-8 mx-auto mb-2 opacity-30" /><p className="text-sm">No logs found</p></td></tr>
                ) : (
                  logs.map(log => {
                    const cfg = actionConfig[log.action] ?? { label: log.action.replace(/_/g, " "), color: "bg-muted text-muted-foreground" }
                    return (
                      <tr key={log.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={cfg.color}>{cfg.label}</Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{log.details ?? "—"}</td>
                        <td className="px-4 py-3 text-xs">{log.user?.name ?? log.user?.email ?? <span className="text-muted-foreground">System</span>}</td>
                        <td className="px-4 py-3 text-right text-muted-foreground text-xs tabular-nums">{new Date(log.createdAt).toLocaleString()}</td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}
