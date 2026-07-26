"use client"

import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

interface ProgressBarProps {
  value: number
  max?: number
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
  label?: string
  color?: "default" | "cpu" | "ram" | "disk" | "swap"
  animated?: boolean
  className?: string
}

const colorMap = {
  default: "bg-primary",
  cpu: "bg-blue-500",
  ram: "bg-emerald-500",
  disk: "bg-violet-500",
  swap: "bg-amber-500",
}

const warningColor = (value: number, base: string) => {
  if (value > 90) return "bg-red-500"
  if (value > 75) return "bg-amber-500"
  return base
}

export function ProgressBar({
  value,
  max = 100,
  size = "md",
  showLabel = true,
  label,
  color = "default",
  animated = true,
  className,
}: ProgressBarProps) {
  const percent = Math.min(Math.max((value / max) * 100, 0), 100)
  const baseColor = colorMap[color]
  const barColor = warningColor(percent, baseColor)

  const heights = { sm: "h-1.5", md: "h-2.5", lg: "h-3.5" }

  return (
    <div className={cn("space-y-1", className)}>
      {(showLabel || label) && (
        <div className="flex items-center justify-between text-xs">
          {label && <span className="text-muted-foreground">{label}</span>}
          {showLabel && (
            <span className={cn(
              "font-medium tabular-nums",
              percent > 90 ? "text-red-500" : percent > 75 ? "text-amber-500" : "text-foreground"
            )}>
              {Math.round(percent)}%
            </span>
          )}
        </div>
      )}
      <div className={cn("w-full rounded-full bg-muted overflow-hidden", heights[size])}>
        <motion.div
          initial={animated ? { width: 0 } : undefined}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={cn("h-full rounded-full transition-colors", barColor, heights[size])}
          style={{
            boxShadow: percent > 0 ? `0 0 8px ${percent > 90 ? "rgba(239,68,68,0.3)" : "rgba(59,130,246,0.2)"}` : undefined,
          }}
        />
      </div>
    </div>
  )
}
