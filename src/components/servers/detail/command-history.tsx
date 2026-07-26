"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, Terminal, WifiOff, CheckCircle2, XCircle } from "lucide-react"
import type { CommandHistoryEntry } from "@/types/server"

export function CommandHistory({ serverId }: { serverId: string }) {
  const [history, setHistory] = useState<CommandHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/servers/${serverId}/command-history`)
      if (!res.ok) {
        setError("Failed to fetch command history")
        return
      }
      setHistory(await res.json())
      setError(null)
    } catch {
      setError("Failed to fetch command history")
    } finally {
      setLoading(false)
    }
  }, [serverId])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const filtered = history.filter(
    (entry) =>
      entry.command.toLowerCase().includes(search.toLowerCase()) ||
      entry.username.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-4 w-64 flex-1" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-16" />
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <WifiOff className="h-10 w-10 mb-3 opacity-30" />
          <p className="text-sm">{error}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search commands..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {filtered.length} command{filtered.length !== 1 ? "s" : ""}
        </p>
      </div>

      <Card>
        <div className="max-h-[500px] overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                <th className="text-left font-medium px-4 py-2.5">Command</th>
                <th className="text-left font-medium px-4 py-2.5 w-24">User</th>
                <th className="text-left font-medium px-4 py-2.5 w-32">Time</th>
                <th className="text-right font-medium px-4 py-2.5 w-20">Exit Code</th>
                <th className="text-center font-medium px-4 py-2.5 w-20">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Terminal className="h-8 w-8 opacity-30" />
                      <p className="text-sm">No command history yet</p>
                      <p className="text-xs">Commands executed via quick command or console will appear here.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-4 py-2.5">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
                        {entry.command.length > 60
                          ? entry.command.slice(0, 60) + "..."
                          : entry.command}
                      </code>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {entry.username}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">
                      {entry.exitCode !== null ? (
                        <span className={entry.exitCode === 0 ? "text-emerald-500" : "text-destructive"}>
                          {entry.exitCode}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-center">
                        {entry.success ? (
                          <Badge variant="default" className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20 gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Success
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="gap-1">
                            <XCircle className="h-3 w-3" />
                            Failed
                          </Badge>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
