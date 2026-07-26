"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { Search, RefreshCw, Loader2, WifiOff, Play, Square, RotateCw, Server } from "lucide-react"
import { toast } from "sonner"
import type { ServiceInfo } from "@/types/server"

export function Services({ serverId }: { serverId: string }) {
  const [services, setServices] = useState<ServiceInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [actionTarget, setActionTarget] = useState<string | null>(null)
  const [actionType, setActionType] = useState<"start" | "stop" | "restart" | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchServices = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true)
    try {
      const res = await fetch(`/api/servers/${serverId}/services`)
      if (!res.ok) {
        if (res.status === 503) setError("Server is offline")
        else setError("Failed to fetch services")
        return
      }
      setServices(await res.json())
      setError(null)
    } catch {
      setError("Failed to fetch services")
    } finally {
      setLoading(false)
    }
  }, [serverId])

  useEffect(() => {
    fetchServices(true)
    intervalRef.current = setInterval(() => fetchServices(), 15000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fetchServices])

  const handleAction = async (name: string, action: "start" | "stop" | "restart") => {
    setActionTarget(name)
    setActionType(action)
    setActionLoading(true)
    try {
      const res = await fetch(`/api/servers/${serverId}/services/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      })
      if (res.ok) {
        toast.success(`${name}: ${action} successful`)
        fetchServices()
      } else {
        const data = await res.json()
        toast.error(data.error ?? `Failed to ${action} ${name}`)
      }
    } catch {
      toast.error(`Failed to ${action} ${name}`)
    } finally {
      setActionLoading(false)
      setActionTarget(null)
      setActionType(null)
    }
  }

  const filtered = services.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.status.toLowerCase().includes(search.toLowerCase())
  )

  const statusBadge = (status: string) => {
    switch (status) {
      case "active":
      case "running":
        return <Badge variant="default" className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20">active</Badge>
      case "inactive":
      case "dead":
        return <Badge variant="secondary" className="text-muted-foreground">inactive</Badge>
      case "failed":
        return <Badge variant="destructive">failed</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-24" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-4 w-48 flex-1" />
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-14" />
              <div className="flex gap-1">
                <Skeleton className="h-7 w-7" />
                <Skeleton className="h-7 w-7" />
                <Skeleton className="h-7 w-7" />
              </div>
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
          <Button variant="link" onClick={() => fetchServices(true)} className="mt-2">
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
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => fetchServices()}>
          <RefreshCw className="mr-1 h-3 w-3" />
          Refresh
        </Button>
        <p className="text-xs text-muted-foreground">
          {filtered.length} service{filtered.length !== 1 ? "s" : ""}
        </p>
      </div>

      <Card>
        <div className="max-h-[500px] overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                <th className="text-left font-medium px-4 py-2.5">Service</th>
                <th className="text-left font-medium px-4 py-2.5 w-24">Status</th>
                <th className="text-left font-medium px-4 py-2.5 w-20">Auto-start</th>
                <th className="text-center font-medium px-4 py-2.5 w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Server className="h-8 w-8 opacity-30" />
                      <p className="text-sm">No services found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((svc) => (
                  <tr
                    key={svc.name}
                    className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-4 py-2.5 font-medium">{svc.name}</td>
                    <td className="px-4 py-2.5">{statusBadge(svc.status)}</td>
                    <td className="px-4 py-2.5">
                      {svc.enabled ? (
                        <Badge variant="outline" className="text-emerald-500 border-emerald-500/30">enabled</Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">disabled</Badge>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-emerald-500 hover:text-emerald-600 hover:bg-emerald-500/10"
                          disabled={actionLoading && actionTarget === svc.name}
                          onClick={() => handleAction(svc.name, "start")}
                        >
                          {actionLoading && actionTarget === svc.name && actionType === "start" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                          disabled={actionLoading && actionTarget === svc.name}
                          onClick={() => handleAction(svc.name, "stop")}
                        >
                          {actionLoading && actionTarget === svc.name && actionType === "stop" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Square className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                          disabled={actionLoading && actionTarget === svc.name}
                          onClick={() => handleAction(svc.name, "restart")}
                        >
                          {actionLoading && actionTarget === svc.name && actionType === "restart" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCw className="h-3.5 w-3.5" />
                          )}
                        </Button>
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
