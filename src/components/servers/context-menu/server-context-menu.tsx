"use client"

import { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  ExternalLink,
  RefreshCw,
  Terminal,
  RotateCw,
  Power,
  Pencil,
  Trash2,
} from "lucide-react"

interface ContextMenuProps {
  x: number
  y: number
  open: boolean
  onClose: () => void
  onOpen: () => void
  onCheck: () => void
  onRefresh: () => void
  onCommand: () => void
  onReboot: () => void
  onShutdown: () => void
  onEdit: () => void
  onDelete: () => void
}

const items = [
  { id: "open", label: "Open", icon: ExternalLink },
  { id: "check", label: "Check Connection", icon: RefreshCw },
  { id: "refresh", label: "Refresh Info", icon: RotateCw },
  null,
  { id: "command", label: "Execute Command", icon: Terminal },
  null,
  { id: "reboot", label: "Reboot", icon: RotateCw },
  { id: "shutdown", label: "Shutdown", icon: Power },
  null,
  { id: "edit", label: "Edit", icon: Pencil },
  { id: "delete", label: "Delete", icon: Trash2 },
] as const

export function ServerContextMenu({
  x,
  y,
  open,
  onClose,
  onOpen,
  onCheck,
  onRefresh,
  onCommand,
  onReboot,
  onShutdown,
  onEdit,
  onDelete,
}: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("mousedown", handleClick)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClick)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, onClose])

  const handleAction = (id: string) => {
    onClose()
    const actions: Record<string, () => void> = {
      open: onOpen,
      check: onCheck,
      refresh: onRefresh,
      command: onCommand,
      reboot: onReboot,
      shutdown: onShutdown,
      edit: onEdit,
      delete: onDelete,
    }
    actions[id]?.()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.1 }}
          style={{ left: x, top: y }}
          className="fixed z-[100] w-56 overflow-hidden rounded-lg border bg-popover p-1 shadow-lg"
        >
          {items.map((item, i) =>
            item === null ? (
              <div key={`sep-${i}`} className="my-1 border-t" />
            ) : (
              <button
                key={item.id}
                onClick={() => handleAction(item.id)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
              >
                <item.icon className="h-4 w-4 text-muted-foreground" />
                {item.label}
              </button>
            )
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
