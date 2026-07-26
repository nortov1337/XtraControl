"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Terminal, RefreshCw, Server } from "lucide-react"
import { motion } from "framer-motion"

interface QuickActionsProps {
  onAddServer: () => void
  onCheckAll: () => void
  onRefreshAll: () => void
}

export function QuickActions({ onAddServer, onCheckAll, onRefreshAll }: QuickActionsProps) {
  const actions = [
    { label: "Add Server", icon: Plus, onClick: onAddServer, variant: "default" as const },
    { label: "Check All", icon: Server, onClick: onCheckAll, variant: "outline" as const },
    { label: "Refresh All", icon: RefreshCw, onClick: onRefreshAll, variant: "outline" as const },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.15 }}
    >
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <Button
              key={action.label}
              variant={action.variant}
              size="sm"
              onClick={action.onClick}
              className="gap-2"
            >
              <action.icon className="h-4 w-4" />
              {action.label}
            </Button>
          ))}
        </CardContent>
      </Card>
    </motion.div>
  )
}
