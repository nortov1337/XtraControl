"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { motion } from "framer-motion"
import { toast } from "sonner"
import { Settings, Loader2, ShieldAlert, Upload, X } from "lucide-react"

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [currentUserRole, setCurrentUserRole] = useState("user")
  const logoInputRef = useRef<HTMLInputElement>(null)
  const faviconInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch("/api/user/me").then(r => r.ok ? r.json() : null).then(d => { if (d?.role) setCurrentUserRole(d.role) }).catch(() => {})
  }, [])

  useEffect(() => {
    fetch("/api/admin/settings").then(r => r.ok ? r.json() : {}).then(setSettings).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      })
      if (!res.ok) { toast.error("Failed to save"); return }
      toast.success("Settings saved")
    } catch {
      toast.error("Failed to save")
    } finally {
      setSaving(false)
    }
  }

  const update = (key: string, value: string) => setSettings(prev => ({ ...prev, [key]: value }))

  const handleImageUpload = async (key: string, file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      update(key, dataUrl)
    }
    reader.readAsDataURL(file)
  }

  const removeImage = (key: string) => update(key, "")

  if (currentUserRole !== "admin") {
    return <div className="flex flex-col items-center justify-center py-20 text-muted-foreground"><ShieldAlert className="h-12 w-12 mb-4 opacity-30" /><h2 className="text-lg font-medium">Access Denied</h2></div>
  }

  if (loading) return <div className="space-y-4 max-w-xl">{[1,2,3,4,5].map(i => <Card key={i}><CardHeader><Skeleton className="h-5 w-32" /></CardHeader><CardContent><Skeleton className="h-9 w-full" /></CardContent></Card>)}</div>

  return (
    <div className="space-y-8 max-w-xl">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold tracking-tight">Panel Settings</h1>
        <p className="text-muted-foreground">Configure panel-wide settings</p>
      </motion.div>

      <Card>
        <CardHeader><div className="flex items-center gap-2"><Settings className="h-4 w-4 text-muted-foreground" /><CardTitle className="text-base">General</CardTitle></div><CardDescription>Basic panel configuration</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Panel Name</Label>
            <Input value={settings.panel_name ?? "XtraControl"} onChange={(e) => update("panel_name", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Panel Description</Label>
            <Input value={settings.panel_description ?? "VPS Management Panel"} onChange={(e) => update("panel_description", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Registration Mode</Label>
            <div className="flex gap-2">
              <Button variant={settings.allow_registration !== "false" ? "default" : "outline"} size="sm" onClick={() => update("allow_registration", "true")}>Open</Button>
              <Button variant={settings.allow_registration === "false" ? "default" : "outline"} size="sm" onClick={() => update("allow_registration", "false")}>Closed</Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Max Servers Per User</Label>
            <Input type="number" value={settings.max_servers_per_user ?? "10"} onChange={(e) => update("max_servers_per_user", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><div className="flex items-center gap-2"><Upload className="h-4 w-4 text-muted-foreground" /><CardTitle className="text-base">Branding</CardTitle></div><CardDescription>Upload logo and favicon for the panel</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Logo</Label>
            <div className="flex items-center gap-3">
              <input type="file" ref={logoInputRef} accept="image/*" className="hidden" onChange={(e) => handleImageUpload("panel_logo", e.target.files?.[0] ?? null)} />
              <Button variant="outline" size="sm" onClick={() => logoInputRef.current?.click()}>
                <Upload className="mr-1 h-3 w-3" /> Upload Logo
              </Button>
              {settings.panel_logo && (
                <>
                  <img src={settings.panel_logo} alt="Logo" className="h-10 rounded border" />
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeImage("panel_logo")}><X className="h-4 w-4" /></Button>
                </>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Favicon</Label>
            <div className="flex items-center gap-3">
              <input type="file" ref={faviconInputRef} accept="image/*" className="hidden" onChange={(e) => handleImageUpload("panel_favicon", e.target.files?.[0] ?? null)} />
              <Button variant="outline" size="sm" onClick={() => faviconInputRef.current?.click()}>
                <Upload className="mr-1 h-3 w-3" /> Upload Favicon
              </Button>
              {settings.panel_favicon && (
                <>
                  <img src={settings.panel_favicon} alt="Favicon" className="h-8 w-8 rounded border object-contain" />
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeImage("panel_favicon")}><X className="h-4 w-4" /></Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} size="lg">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save All Settings
        </Button>
      </div>
    </div>
  )
}
