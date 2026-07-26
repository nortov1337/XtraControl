"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Terminal } from "lucide-react"

interface CommandModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  serverId: string
}

export function CommandModal({ open, onOpenChange, serverId }: CommandModalProps) {
  const [command, setCommand] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{
    stdout: string
    stderr: string
    code: number | null
    duration?: number
  } | null>(null)
  const [error, setError] = useState("")

  const handleExecute = async () => {
    if (!command.trim()) return
    setLoading(true)
    setError("")
    setResult(null)

    try {
      const res = await fetch(`/api/servers/${serverId}/command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? "Failed to execute command")
      }

      setResult(await res.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to execute command")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Terminal className="h-4 w-4" />
            Execute Command
          </DialogTitle>
          <DialogDescription>
            Run a command on the remote server.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="command">Command</Label>
            <div className="flex gap-2">
              <Input
                id="command"
                placeholder="ls -la"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleExecute()
                }}
                className="flex-1"
              />
              <Button onClick={handleExecute} disabled={loading || !command.trim()}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Execute
              </Button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Exit code:</span>
                  <span
                    className={
                      result.code === 0
                        ? "text-emerald-500 font-medium"
                        : "text-destructive font-medium"
                    }
                  >
                    {result.code ?? "N/A"}
                  </span>
                </div>
                {result.duration !== undefined && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Duration:</span>
                    <span className="font-medium">{result.duration}ms</span>
                  </div>
                )}
              </div>

              {result.stdout && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">STDOUT</p>
                  <pre className="max-h-40 overflow-auto rounded-lg bg-muted p-3 text-xs font-mono">
                    {result.stdout}
                  </pre>
                </div>
              )}

              {result.stderr && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-destructive">STDERR</p>
                  <pre className="max-h-40 overflow-auto rounded-lg bg-destructive/5 p-3 text-xs font-mono text-destructive">
                    {result.stderr}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
