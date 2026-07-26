"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ProgressBar } from "@/components/ui/progress-bar"
import { Skeleton } from "@/components/ui/skeleton"
import { Cpu, MemoryStick, HardDrive, Timer, Activity, WifiOff } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import type { MonitoringData } from "@/types/server"

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const parts: string[] = []
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  return parts.join(" ") || "<1m"
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`
}

const MAX_HISTORY = 60

export function Monitoring({ serverId }: { serverId: string }) {
  const [data, setData] = useState<MonitoringData | null>(null)
  const [history, setHistory] = useState<MonitoringData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/servers/${serverId}/monitoring`)
      if (!res.ok) {
        if (res.status === 503) {
          setError("Server is offline")
        } else {
          setError("Failed to fetch monitoring data")
        }
        return
      }
      const newData: MonitoringData = await res.json()
      setData(newData)
      setError(null)
      setHistory((prev) => {
        const next = [...prev, newData]
        if (next.length > MAX_HISTORY) return next.slice(next.length - MAX_HISTORY)
        return next
      })
    } catch {
      setError("Failed to fetch monitoring data")
    } finally {
      setLoading(false)
    }
  }, [serverId])

  useEffect(() => {
    fetchData()
    intervalRef.current = setInterval(fetchData, 5000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fetchData])

  const chartData = history.map((d, i) => ({
    time: i,
    cpu: d.cpu,
    ram: d.ram,
    disk: d.disk,
  }))

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-16" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-2 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
      </div>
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

  if (!data) return null

  const chartConfig = [
    { key: "cpu", label: "CPU", color: "#3b82f6" },
    { key: "ram", label: "RAM", color: "#10b981" },
    { key: "disk", label: "Disk", color: "#8b5cf6" },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <AnimatePresence mode="popLayout">
          <motion.div
            key="cpu"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            layout
          >
            <Card className="group hover:shadow-lg hover:shadow-blue-500/5 transition-shadow duration-300">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">CPU</CardTitle>
                  <Cpu className="h-4 w-4 text-blue-500" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <motion.p
                  key={data.cpu}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold tabular-nums"
                >
                  {data.cpu}%
                </motion.p>
                <ProgressBar value={data.cpu} size="sm" showLabel={false} color="cpu" />
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            key="ram"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, delay: 0.05 }}
            layout
          >
            <Card className="group hover:shadow-lg hover:shadow-emerald-500/5 transition-shadow duration-300">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">RAM</CardTitle>
                  <MemoryStick className="h-4 w-4 text-emerald-500" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <motion.p
                  key={data.ram}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold tabular-nums"
                >
                  {data.ram}%
                </motion.p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(data.ramUsed)} / {formatBytes(data.ramTotal)}
                </p>
                <ProgressBar value={data.ram} size="sm" showLabel={false} color="ram" />
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            key="disk"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, delay: 0.1 }}
            layout
          >
            <Card className="group hover:shadow-lg hover:shadow-violet-500/5 transition-shadow duration-300">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Disk</CardTitle>
                  <HardDrive className="h-4 w-4 text-violet-500" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <motion.p
                  key={data.disk}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold tabular-nums"
                >
                  {data.disk}%
                </motion.p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(data.diskUsed)} / {formatBytes(data.diskTotal)}
                </p>
                <ProgressBar value={data.disk} size="sm" showLabel={false} color="disk" />
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            key="swap"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, delay: 0.15 }}
            layout
          >
            <Card className="group hover:shadow-lg hover:shadow-amber-500/5 transition-shadow duration-300">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Swap</CardTitle>
                  <Activity className="h-4 w-4 text-amber-500" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <motion.p
                  key={data.swap}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold tabular-nums"
                >
                  {data.swap}%
                </motion.p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(data.swapUsed)} / {formatBytes(data.swapTotal)}
                </p>
                <ProgressBar value={data.swap} size="sm" showLabel={false} color="swap" />
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            key="uptime"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, delay: 0.2 }}
            layout
          >
            <Card className="group hover:shadow-lg transition-shadow duration-300">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Uptime</CardTitle>
                  <Timer className="h-4 w-4 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <motion.p
                  key={data.uptime}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold tabular-nums"
                >
                  {formatUptime(data.uptime)}
                </motion.p>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Resource Usage History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="time"
                  tick={false}
                  axisLine={{ stroke: "hsl(var(--border))" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={{ stroke: "hsl(var(--border))" }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "13px",
                  }}
                  labelFormatter={() => ""}
                />
                {chartConfig.map((cfg) => (
                  <Line
                    key={cfg.key}
                    type="monotone"
                    dataKey={cfg.key}
                    stroke={cfg.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-6 mt-4">
            {chartConfig.map((cfg) => (
              <div key={cfg.key} className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cfg.color }} />
                {cfg.label}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
