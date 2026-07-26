"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { motion } from "framer-motion"
import { History, Plus, Trash2, RefreshCw, Terminal, Wifi, Pencil, Server } from "lucide-react"
import type { ActivityLog } from "@/types/server"

const actionConfig: Record<string, { icon: typeof History; color: string }> = {
  create: { icon: Plus, color: "text-emerald-500" },
  delete: { icon: Trash2, color: "text-red-500" },
  update: { icon: Pencil, color: "text-blue-500" },
  check: { icon: Wifi, color: "text-violet-500" },
  refresh: { icon: RefreshCw, color: "text-amber-500" },
  command: { icon: Terminal, color: "text-cyan-500" },
  connect: { icon: Server, color: "text-primary" },
}

interface ActivityFeedProps {
  activities: ActivityLog[]
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.2 }}
    >
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-muted-foreground">
              <History className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No activity yet</p>
            </div>
          ) : (
            <div className="space-y-1">
              {activities.map((activity, i) => {
                const config = actionConfig[activity.action] ?? {
                  icon: History,
                  color: "text-muted-foreground",
                }
                const Icon = config.icon
                return (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03, duration: 0.2 }}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-muted/50 transition-colors"
                  >
                    <div className={`${config.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate">{activity.details ?? activity.action}</p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatTime(activity.createdAt)}
                    </span>
                  </motion.div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

function formatTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}
