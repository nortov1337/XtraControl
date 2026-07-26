"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Search, Activity, Clock, Server, Terminal, Plus, Trash2, RefreshCw, Wifi, Power, RotateCw } from "lucide-react"
import { motion } from "framer-motion"

const actionIcons: Record<string, React.ReactNode> = {
  create: <Plus className="h-3.5 w-3.5" />,
  update: <RefreshCw className="h-3.5 w-3.5" />,
  delete: <Trash2 className="h-3.5 w-3.5" />,
  check: <Wifi className="h-3.5 w-3.5" />,
  refresh: <RefreshCw className="h-3.5 w-3.5" />,
  command: <Terminal className="h-3.5 w-3.5" />,
  connect: <Server className="h-3.5 w-3.5" />,
  reboot: <RotateCw className="h-3.5 w-3.5" />,
  shutdown: <Power className="h-3.5 w-3.5" />,
  file_write: <Activity className="h-3.5 w-3.5" />,
  file_delete: <Trash2 className="h-3.5 w-3.5" />,
  file_rename: <Activity className="h-3.5 w-3.5" />,
  file_mkdir: <Plus className="h-3.5 w-3.5" />,
}

const actionColors: Record<string, string> = {
  create: "bg-emerald-500/10 text-emerald-600",
  delete: "bg-red-500/10 text-red-600",
  command: "bg-blue-500/10 text-blue-600",
  shutdown: "bg-red-500/10 text-red-600",
  reboot: "bg-amber-500/10 text-amber-600",
  check: "bg-violet-500/10 text-violet-600",
}

interface ActivityEntry {
  id: string
  action: string
  details: string | null
  createdAt: string
  server: { name: string } | null
}

export default function ActivityPage() {
  const [items, setItems] = useState<ActivityEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [actionFilter, setActionFilter] = useState("")
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  const fetchActivity = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page) })
      if (search) params.set("search", search)
      if (actionFilter) params.set("action", actionFilter)
      const res = await fetch(`/api/activity?${params}`)
      if (!res.ok) throw Error()
      const data = await res.json()
      setItems(data.items)
      setTotal(data.total)
    } catch {} finally { setLoading(false) }
  }, [search, actionFilter, page])

  useEffect(() => { fetchActivity() }, [fetchActivity])

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold tracking-tight">Activity Log</h1>
        <p className="text-muted-foreground">Your recent actions across all servers</p>
      </motion.div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search activity..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="pl-9 h-9" />
        </div>
        <div className="w-36">
          <Select value={actionFilter} onValueChange={(v) => { if (v) { setActionFilter(v === "all" ? "" : v); setPage(1) } }}>
            <SelectTrigger className="h-9"><SelectValue placeholder="All" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              <SelectItem value="create">Create</SelectItem>
              <SelectItem value="update">Update</SelectItem>
              <SelectItem value="delete">Delete</SelectItem>
              <SelectItem value="check">Check</SelectItem>
              <SelectItem value="refresh">Refresh</SelectItem>
              <SelectItem value="command">Command</SelectItem>
              <SelectItem value="connect">Connect</SelectItem>
              <SelectItem value="reboot">Reboot</SelectItem>
              <SelectItem value="shutdown">Shutdown</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">{total} entries</p>
      </div>

      <Card>
        {loading ? (
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 8 }).map((_, i) => (<div key={i} className="flex items-center gap-3"><Skeleton className="h-5 w-20" /><Skeleton className="h-4 w-64 flex-1" /><Skeleton className="h-4 w-28" /></div>))}
          </CardContent>
        ) : (
          <div className="max-h-[600px] overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left font-medium px-4 py-2.5 w-24">Action</th>
                  <th className="text-left font-medium px-4 py-2.5">Details</th>
                  <th className="text-left font-medium px-4 py-2.5 w-32">Server</th>
                  <th className="text-right font-medium px-4 py-2.5 w-36">Date</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={4} className="py-12 text-center text-muted-foreground"><Activity className="h-8 w-8 mx-auto mb-2 opacity-30" /><p className="text-sm">No activity yet</p></td></tr>
                ) : (
                  items.map((entry) => (
                    <tr key={entry.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-2.5">
                        <Badge variant="outline" className={`gap-1 ${actionColors[entry.action] ?? "bg-muted text-muted-foreground"}`}>
                          {actionIcons[entry.action] ?? <Activity className="h-3.5 w-3.5" />}
                          {entry.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{entry.details ?? "—"}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{entry.server?.name ?? "—"}</td>
                      <td className="px-4 py-2.5 text-right text-xs text-muted-foreground tabular-nums">{new Date(entry.createdAt).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {total > 30 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {page} of {Math.ceil(total / 30)}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= Math.ceil(total / 30)} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}
