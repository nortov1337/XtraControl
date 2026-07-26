"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Search, ShieldAlert, Loader2, Trash2, ArrowUpDown, Eye, Edit3, User, Mail, Server, CalendarDays, Clock } from "lucide-react"
import { toast } from "sonner"
import { motion } from "framer-motion"

interface AdminUser {
  id: string
  name: string | null
  email: string
  role: string
  banned: boolean
  createdAt: string
  updatedAt: string
  _count: { servers: number }
}

type SortKey = "name" | "email" | "role" | "createdAt"

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [currentUserRole, setCurrentUserRole] = useState("user")
  const [sort, setSort] = useState<SortKey>("createdAt")
  const [order, setOrder] = useState<"asc" | "desc">("desc")
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 20

  // View user detail
  const [viewUser, setViewUser] = useState<AdminUser | null>(null)

  // Edit user
  const [editTarget, setEditTarget] = useState<AdminUser | null>(null)
  const [editName, setEditName] = useState("")
  const [editEmail, setEditEmail] = useState("")
  const [editRole, setEditRole] = useState("")
  const [saving, setSaving] = useState(false)

  // Delete user
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    fetch("/api/user/me").then(r => r.ok ? r.json() : null).then(d => { if (d?.role) setCurrentUserRole(d.role) }).catch(() => {})
  }, [])

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ sort, order, page: String(page) })
      if (search) params.set("search", search)
      if (roleFilter) params.set("role", roleFilter)
      const res = await fetch(`/api/admin/users?${params}`)
      if (!res.ok) throw Error()
      const data = await res.json()
      setUsers(data.users)
      setTotal(data.total)
    } catch {
      toast.error("Failed to load users")
    } finally {
      setLoading(false)
    }
  }, [search, roleFilter, sort, order, page])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const toggleSort = (key: SortKey) => {
    if (sort === key) { setOrder(order === "asc" ? "desc" : "asc") }
    else { setSort(key); setOrder("asc") }
    setPage(1)
  }

  const handleEdit = async () => {
    if (!editTarget) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/users/${editTarget.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, email: editEmail, role: editRole }),
      })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Failed") }
      toast.success("User updated")
      setEditTarget(null)
      fetchUsers()
    } catch (e) {
      toast.error(String(e))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, { method: "DELETE" })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Failed") }
      toast.success("User deleted")
      setDeleteTarget(null)
      fetchUsers()
    } catch (e) {
      toast.error(String(e))
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  if (currentUserRole !== "admin") {
    return <div className="flex flex-col items-center justify-center py-20 text-muted-foreground"><ShieldAlert className="h-12 w-12 mb-4 opacity-30" /><h2 className="text-lg font-medium">Access Denied</h2></div>
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <p className="text-muted-foreground">Manage system users</p>
      </motion.div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search by name or email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="pl-9 h-9" />
        </div>
        <div className="w-36">
          <Select value={roleFilter} onValueChange={(v) => { if (v) { setRoleFilter(v === "all" ? "" : v); setPage(1) } }}>
            <SelectTrigger className="h-9"><SelectValue placeholder="All roles" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="user">User</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">{total} users</p>
      </div>

      <Card>
        {loading ? (
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (<div key={i} className="flex items-center gap-4"><Skeleton className="h-4 w-48" /><Skeleton className="h-4 w-24" /><Skeleton className="h-5 w-16" /><Skeleton className="h-4 w-12" /><Skeleton className="h-4 w-24" /></div>))}
          </CardContent>
        ) : (
          <div className="max-h-[600px] overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left font-medium px-4 py-3">ID</th>
                  <th className="text-left font-medium px-4 py-3">
                    <button className="inline-flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => toggleSort("name")}>
                      Username <ArrowUpDown className={`h-3 w-3 ${sort === "name" ? "text-foreground" : "opacity-30"}`} />
                    </button>
                  </th>
                  <th className="text-left font-medium px-4 py-3">
                    <button className="inline-flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => toggleSort("email")}>
                      Email <ArrowUpDown className={`h-3 w-3 ${sort === "email" ? "text-foreground" : "opacity-30"}`} />
                    </button>
                  </th>
                  <th className="text-left font-medium px-4 py-3">
                    <button className="inline-flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => toggleSort("role")}>
                      Role <ArrowUpDown className={`h-3 w-3 ${sort === "role" ? "text-foreground" : "opacity-30"}`} />
                    </button>
                  </th>
                  <th className="text-center font-medium px-4 py-3">Servers</th>
                  <th className="text-right font-medium px-4 py-3">
                    <button className="inline-flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => toggleSort("createdAt")}>
                      Registered <ArrowUpDown className={`h-3 w-3 ${sort === "createdAt" ? "text-foreground" : "opacity-30"}`} />
                    </button>
                  </th>
                  <th className="text-center font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr><td colSpan={7} className="py-16 text-center text-muted-foreground"><User className="h-8 w-8 mx-auto mb-2 opacity-30" /><p className="text-sm">No users found</p></td></tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{u.id.slice(0, 8)}...</td>
                      <td className="px-4 py-3 font-medium">{u.name ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                      <td className="px-4 py-3"><Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role}</Badge></td>
                      <td className="px-4 py-3 text-center tabular-nums">{u._count.servers}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setViewUser(u)}><Eye className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditTarget(u); setEditName(u.name ?? ""); setEditEmail(u.email); setEditRole(u.role) }}><Edit3 className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget(u)}><Trash2 className="h-3.5 w-3.5" /></Button>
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

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      {/* View User Dialog */}
      <Dialog open={!!viewUser} onOpenChange={(o) => { if (!o) setViewUser(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>User Details</DialogTitle></DialogHeader>
          {viewUser && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><p className="text-xs text-muted-foreground">ID</p><p className="text-sm font-mono">{viewUser.id}</p></div>
                <div className="space-y-1"><p className="text-xs text-muted-foreground">Role</p><Badge variant={viewUser.role === "admin" ? "default" : "secondary"}>{viewUser.role}</Badge></div>
                <div className="space-y-1"><p className="text-xs text-muted-foreground">Username</p><p className="text-sm font-medium">{viewUser.name ?? "—"}</p></div>
                <div className="space-y-1"><p className="text-xs text-muted-foreground">Email</p><p className="text-sm">{viewUser.email}</p></div>
                <div className="space-y-1"><p className="text-xs text-muted-foreground">Servers</p><p className="text-sm">{viewUser._count.servers}</p></div>
                <div className="space-y-1"><p className="text-xs text-muted-foreground">Status</p><Badge variant={viewUser.banned ? "destructive" : "default"}>{viewUser.banned ? "Banned" : "Active"}</Badge></div>
                <div className="space-y-1"><p className="text-xs text-muted-foreground">Created</p><p className="text-sm">{new Date(viewUser.createdAt).toLocaleString()}</p></div>
                <div className="space-y-1"><p className="text-xs text-muted-foreground">Last Updated</p><p className="text-sm">{new Date(viewUser.updatedAt).toLocaleString()}</p></div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={!!editTarget} onOpenChange={(o) => { if (!o) setEditTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Edit User</DialogTitle><DialogDescription>Update details for {editTarget?.email}</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Username</Label><Input value={editName} onChange={(e) => setEditName(e.target.value)} /></div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} /></div>
            <div className="space-y-2"><Label>Role</Label>
              <Select value={editRole} onValueChange={(v) => { if (v) setEditRole(v) }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button onClick={handleEdit} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save Changes</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Trash2 className="h-4 w-4 text-destructive" />Delete User</DialogTitle>
            <DialogDescription>This action cannot be undone. All associated data will be removed.</DialogDescription>
          </DialogHeader>
          <p className="text-sm">Permanently delete <span className="font-medium">{deleteTarget?.email}</span> and all {deleteTarget?._count.servers} server{deleteTarget?._count.servers !== 1 ? "s" : ""}, command history, and activity logs?</p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>{deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete User</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
