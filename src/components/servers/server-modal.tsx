"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ServerForm } from "./server-form"
import type { ServerFull } from "@/types/server"

interface ServerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  server?: ServerFull | null
  onSubmit: (data: {
    name: string
    description: string
    ip: string
    port: number
    username: string
    authType: string
    password: string
    sshKey: string
  }) => Promise<void>
}

export function ServerModal({ open, onOpenChange, server, onSubmit }: ServerModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{server ? "Edit Server" : "Add Server"}</DialogTitle>
          <DialogDescription>
            {server
              ? "Update the server connection details."
              : "Add a new server to your panel."}
          </DialogDescription>
        </DialogHeader>
        <ServerForm
          key={server?.id ?? "new"}
          initialData={
            server
              ? {
                  name: server.name,
                  description: server.description ?? "",
                  ip: server.ip,
                  port: server.port,
                  username: server.username,
                  authType: server.authType,
                  password: server.password ?? "",
                  sshKey: server.sshKey ?? "",
                }
              : undefined
          }
          onSubmit={onSubmit}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
