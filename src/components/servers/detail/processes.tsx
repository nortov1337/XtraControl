"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, RefreshCw, Loader2, WifiOff, Terminal, Skull } from "lucide-react"
import { toast } from "sonner"
import type { ProcessInfo } from "@/types/server"

export function Processes({ serverId }: { serverId: string }) {
  const [processes, setProcesses] = useState<ProcessInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [refreshing, setRefreshing] = useState(false)
  const [killTarget, setKillTarget] = useState<ProcessInfo | null>(null)
  const [killing, setKilling] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchProcesses = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true)
    else setRefreshing(true)
    try {
      const res = await fetch(`/api/servers/${serverId}/processes`)
      if (!res.ok) {
        if (res.status === 503) setError("Server is offline")
        else setError("Failed to fetch processes")
        return
      }
      setProcesses(await res.json())
      setError(null)
    } catch {
      setError("Failed to fetch processes")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [serverId])

  useEffect(() => {
    fetchProcesses(true)
    intervalRef.current = setInterval(() => fetchProcesses(), 10000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fetchProcesses])

  const handleKill = async () => {
    if (!killTarget) return
    setKilling(true)
    try {
      const res = await fetch(`/api/servers/${serverId}/processes/${killTarget.pid}`, {
        method: "DELETE",
      })
      if (res.ok) {
        setProcesses((prev) => prev.filter((p) => p.pid !== killTarget.pid))
        toast.success(`Process ${killTarget.pid} (${killTarget.name}) terminated`)
      } else {
        const data = await res.json()
        toast.error(data.error ?? "Failed to kill process")
      }
    } catch {
      toast.error("Failed to kill process")
    } finally {
      setKilling(false)
      setKillTarget(null)
    }
  }

  const filtered = processes.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.user.toLowerCase().includes(search.toLowerCase()) ||
      String(p.pid).includes(search)
  )

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-24" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-32 flex-1" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-12" />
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
          <Button variant="link" onClick={() => fetchProcesses(true)} className="mt-2">
            Try again
          </Button>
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
            placeholder="Search processes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchProcesses()}
          disabled={refreshing}
        >
          {refreshing ? (
            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
          ) : (
            <RefreshCw className="mr-1 h-3 w-3" />
          )}
          Refresh
        </Button>
        <p className="text-xs text-muted-foreground">
          {filtered.length} process{filtered.length !== 1 ? "es" : ""}
        </p>
      </div>

      <Card>
        <div className="max-h-[500px] overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                <th className="text-left font-medium px-4 py-2.5 w-20">PID</th>
                <th className="text-left font-medium px-4 py-2.5">Name</th>
                <th className="text-left font-medium px-4 py-2.5 w-24">User</th>
                <th className="text-right font-medium px-4 py-2.5 w-20">CPU %</th>
                <th className="text-right font-medium px-4 py-2.5 w-20">RAM %</th>
                <th className="text-center font-medium px-4 py-2.5 w-16"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Terminal className="h-8 w-8 opacity-30" />
                      <p className="text-sm">No processes found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((proc) => (
                  <tr
                    key={proc.pid}
                    className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-4 py-2.5 font-mono text-xs">{proc.pid}</td>
                    <td className="px-4 py-2.5 font-medium truncate max-w-[200px]">
                      {proc.name}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground text-xs">{proc.user}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      <span className={proc.cpu > 50 ? "text-red-500 font-medium" : ""}>
                        {proc.cpu.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      <span className={proc.ram > 50 ? "text-red-500 font-medium" : ""}>
                        {proc.ram.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => setKillTarget(proc)}
                      >
                        <Skull className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={!!killTarget} onOpenChange={(open) => !open && setKillTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Skull className="h-4 w-4 text-destructive" />
              Terminate Process
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to kill PID{" "}
              <span className="font-mono font-medium">{killTarget?.pid}</span> (
              {killTarget?.name})?
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setKillTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleKill} disabled={killing}>
              {killing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Kill Process
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
