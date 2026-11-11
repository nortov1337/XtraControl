"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2 } from "lucide-react"

interface ServerFormData {
  name: string
  description: string
  ip: string
  port: number
  username: string
  authType: string
  password: string
  sshKey: string
}

interface ServerFormProps {
  initialData?: ServerFormData
  onSubmit: (data: ServerFormData) => Promise<void>
  onCancel: () => void
}

export function ServerForm({ initialData, onSubmit, onCancel }: ServerFormProps) {
  const isEdit = Boolean(initialData)
  const [name, setName] = useState(initialData?.name ?? "")
  const [description, setDescription] = useState(initialData?.description ?? "")
  const [ip, setIp] = useState(initialData?.ip ?? "")
  const [port, setPort] = useState(initialData?.port ?? 22)
  const [username, setUsername] = useState(initialData?.username ?? "")
  const [authType, setAuthType] = useState(initialData?.authType ?? "password")
  // When switching auth type while editing, the new credential must be provided.
  const needsSecret = !isEdit || initialData?.authType !== authType
  const [password, setPassword] = useState(initialData?.password ?? "")
  const [sshKey, setSshKey] = useState(initialData?.sshKey ?? "")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      await onSubmit({
        name,
        description,
        ip,
        port,
        username,
        authType,
        password: authType === "password" ? password : "",
        sshKey: authType === "ssh-key" ? sshKey : "",
      })
    } catch {
      setError("Failed to save server")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          placeholder="My Server"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Optional description..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="ip">IP Address</Label>
        <Input
          id="ip"
          placeholder="192.168.1.1"
          value={ip}
          onChange={(e) => setIp(e.target.value)}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="port">SSH Port</Label>
          <Input
            id="port"
            type="number"
            value={port}
            onChange={(e) => setPort(Number(e.target.value))}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            placeholder="root"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Auth Type</Label>
        <Select value={authType} onValueChange={(v) => v && setAuthType(v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="password">Password</SelectItem>
            <SelectItem value="ssh-key">SSH Key</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {authType === "password" ? (
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isEdit ? "Leave blank to keep the current password" : undefined}
            required={needsSecret}
          />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="sshKey">Private SSH Key</Label>
          <Textarea
            id="sshKey"
            placeholder={
              isEdit
                ? "Leave blank to keep the current key"
                : "-----BEGIN OPENSSH PRIVATE KEY-----..."
            }
            value={sshKey}
            onChange={(e) => setSshKey(e.target.value)}
            rows={4}
            required={needsSecret}
          />
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {initialData ? "Update" : "Add"} Server
        </Button>
      </div>
    </form>
  )
}
