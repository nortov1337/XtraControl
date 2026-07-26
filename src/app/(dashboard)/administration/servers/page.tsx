"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Search, ShieldAlert, Trash2, Wifi, WifiOff, ExternalLink, Loader2, Edit3, Server } from "lucide-react"
import { toast } from "sonner"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"

interface AdminServer {
  id: string
  name: string
  description: string | null
  ip: string
  port: number
  username: string
  status: string
  createdAt: string
  user: { id: string; name: string | null; email: string }
}

export default function AdminServersPage() {
  const [servers, setServers] = useState<AdminServer[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [currentUserRole, setCurrentUserRole] = useState("user")

  const [deleteTarget, setDeleteTarget] = useState<AdminServer | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [editTarget, setEditTarget] = useState<AdminServer | null>(null)
  const [editName, setEditName] = useState("")
  const [editIp, setEditIp] = useState("")
  const [editPort, setEditPort] = useState(22)
  const [editUsername, setEditUsername] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const [saving, setSaving] = useState(false)

  const router = useRouter()

  useEffect(() => {
    fetch("/api/user/me").then(r => r.ok ? r.json() : null).then(d => { if (d?.role) setCurrentUserRole(d.role) }).catch(() => {})
    fetch("/api/admin/servers").then(r => r.ok ? r.json() : []).then(setServers).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const filtered = servers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.ip.includes(search) ||
    (s.user.name ?? s.user.email).toLowerCase().includes(search.toLowerCase())
  )

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/servers/${deleteTarget.id}`, { method: "DELETE" })
      if (!res.ok) { toast.error("Failed to delete"); return }
      setServers(prev => prev.filter(s => s.id !== deleteTarget.id))
      toast.success("Server deleted")
      setDeleteTarget(null)
    } catch {
      toast.error("Failed to delete")
    } finally {
      setDeleting(false)
    }
  }

  const handleEdit = async () => {
    if (!editTarget) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/servers/${editTarget.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, description: editDescription, ip: editIp, port: editPort, username: editUsername }),
      })
      if (!res.ok) { toast.error("Failed to update"); return }
      setServers(prev => prev.map(s => s.id === editTarget.id ? { ...s, name: editName, ip: editIp, port: editPort, username: editUsername, description: editDescription } : s))
      toast.success("Server updated")
      setEditTarget(null)
    } catch {
      toast.error("Failed to update")
    } finally {
      setSaving(false)
    }
  }

  if (currentUserRole !== "admin") {
    return <div className="flex flex-col items-center justify-center py-20 text-muted-foreground"><ShieldAlert className="h-12 w-12 mb-4 opacity-30" /><h2 className="text-lg font-medium">Access Denied</h2></div>
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold tracking-tight">All Servers</h1>
        <p className="text-muted-foreground">Manage all servers across users</p>
      </motion.div>

      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search by name, IP or owner..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9" />
      </div>

      <Card>
        {loading ? (
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (<div key={i} className="flex items-center gap-4"><Skeleton className="h-4 w-32" /><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-28" /><Skeleton className="h-5 w-16" /><Skeleton className="h-4 w-24" /></div>))}
          </CardContent>
        ) : (
          <div className="max-h-[600px] overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left font-medium px-4 py-3">Name</th>
                  <th className="text-left font-medium px-4 py-3">Owner</th>
                  <th className="text-left font-medium px-4 py-3">IP</th>
                  <th className="text-center font-medium px-4 py-3">Status</th>
                  <th className="text-right font-medium px-4 py-3">Created</th>
                  <th className="text-center font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="py-16 text-center text-muted-foreground"><Server className="h-8 w-8 mx-auto mb-2 opacity-30" /><p className="text-sm">No servers found</p></td></tr>
                ) : (
                  filtered.map(s => (
                    <tr key={s.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3 font-medium">{s.name}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{s.user.name ?? s.user.email}</td>
                      <td className="px-4 py-3 font-mono text-xs">{s.ip}:{s.port}</td>
                      <td className="px-4 py-3 text-center">
                        {s.status === "online"
                          ? <Wifi className="h-4 w-4 text-emerald-500 mx-auto" />
                          : <WifiOff className="h-4 w-4 text-muted-foreground mx-auto" />}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground text-xs">{new Date(s.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => router.push(`/servers/${s.id}`)} title="Open">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditTarget(s); setEditName(s.name); setEditIp(s.ip); setEditPort(s.port); setEditUsername(s.username); setEditDescription(s.description ?? "") }} title="Edit">
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget(s)} title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={!!editTarget} onOpenChange={(o) => { if (!o) setEditTarget(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Server</DialogTitle><DialogDescription>Update server details for {editTarget?.name}</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Name</Label><Input value={editName} onChange={(e) => setEditName(e.target.value)} /></div>
            <div className="space-y-2"><Label>Description</Label><Input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} /></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2 space-y-2"><Label>IP Address</Label><Input value={editIp} onChange={(e) => setEditIp(e.target.value)} /></div>
              <div className="space-y-2"><Label>Port</Label><Input type="number" value={editPort} onChange={(e) => setEditPort(Number(e.target.value))} /></div>
            </div>
            <div className="space-y-2"><Label>SSH Username</Label><Input value={editUsername} onChange={(e) => setEditUsername(e.target.value)} /></div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button onClick={handleEdit} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save Changes</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Trash2 className="h-4 w-4 text-destructive" />Delete Server</DialogTitle>
            <DialogDescription>This will permanently delete {deleteTarget?.name} and all associated data.</DialogDescription>
          </DialogHeader>
          <p className="text-sm">Delete server <span className="font-medium">{deleteTarget?.name}</span> ({deleteTarget?.ip}) owned by {deleteTarget?.user?.name ?? deleteTarget?.user?.email}?</p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>{deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete Server</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
