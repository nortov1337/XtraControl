"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Folder,
  File,
  Image,
  Music,
  Video,
  Archive,
  Code,
  ChevronRight,
  ChevronLeft,
  ArrowUp,
  Upload,
  Download,
  Trash2,
  Edit3,
  Plus,
  FolderPlus,
  Loader2,
  WifiOff,
  RefreshCw,
} from "lucide-react"
import { toast } from "sonner"
import { FileEditor } from "./file-editor"

const textExtensions = new Set([
  "txt", "md", "json", "xml", "yml", "yaml", "toml", "ini", "cfg", "conf",
  "js", "jsx", "ts", "tsx", "css", "scss", "less", "html", "htm", "svg",
  "sh", "bash", "zsh", "py", "rb", "php", "java", "go", "rs", "c", "cpp",
  "h", "hpp", "sql", "log", "env", "gitignore", "dockerfile", "makefile",
  "vue", "svelte", "astro", "mjs", "cjs", "mts", "cts",
])

function isTextFile(name: string): boolean {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  return textExtensions.has(ext) || !ext || name === "Makefile" || name === "Dockerfile"
}

function getFileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  if (["jpg", "jpeg", "png", "gif", "webp", "svg", "ico", "bmp"].includes(ext)) return Image
  if (["mp3", "wav", "ogg", "flac"].includes(ext)) return Music
  if (["mp4", "avi", "mkv", "mov"].includes(ext)) return Video
  if (["zip", "tar", "gz", "rar", "7z"].includes(ext)) return Archive
  if (["js", "ts", "py", "jsx", "tsx", "css", "html", "json", "xml", "yml", "yaml", "sh", "bash", "go", "rs", "c", "cpp", "sql", "md"].includes(ext)) return Code
  return File
}

interface FileEntry {
  name: string
  path: string
  type: "file" | "dir" | "link"
  size: number
  mode: string
  modified: string
}

function formatSize(bytes: number): string {
  if (bytes === 0) return "-"
  const units = ["B", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`
}

export function Files({ serverId }: { serverId: string }) {
  const [files, setFiles] = useState<FileEntry[]>([])
  const [currentPath, setCurrentPath] = useState("/")
  const [history, setHistory] = useState<string[]>(["/"])
  const [historyIndex, setHistoryIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorContent, setEditorContent] = useState("")
  const [editorPath, setEditorPath] = useState("")
  const [createDialog, setCreateDialog] = useState<"file" | "dir" | null>(null)
  const [createName, setCreateName] = useState("")
  const [creating, setCreating] = useState(false)
  const [renameTarget, setRenameTarget] = useState<FileEntry | null>(null)
  const [renameName, setRenameName] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<FileEntry | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchFiles = useCallback(async (path: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/servers/${serverId}/files/list?path=${encodeURIComponent(path)}`)
      if (!res.ok) {
        if (res.status === 503) setError("Server is offline")
        else setError("Failed to load files")
        return
      }
      setFiles(await res.json())
    } catch {
      setError("Failed to load files")
    } finally {
      setLoading(false)
    }
  }, [serverId])

  useEffect(() => {
    fetchFiles(currentPath)
  }, [currentPath, fetchFiles])

  const navigateTo = (path: string) => {
    const newHistory = history.slice(0, historyIndex + 1)
    newHistory.push(path)
    setHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
    setCurrentPath(path)
  }

  const goBack = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      setHistoryIndex(newIndex)
      setCurrentPath(history[newIndex])
    }
  }

  const goForward = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1
      setHistoryIndex(newIndex)
      setCurrentPath(history[newIndex])
    }
  }

  const goUp = () => {
    if (currentPath === "/") return
    const parent = currentPath.split("/").slice(0, -1).join("/") || "/"
    navigateTo(parent)
  }

  const handleOpen = async (entry: FileEntry) => {
    if (entry.type === "dir") {
      navigateTo(entry.path)
    } else if (isTextFile(entry.name)) {
      try {
        const res = await fetch(`/api/servers/${serverId}/files/read?path=${encodeURIComponent(entry.path)}`)
        if (!res.ok) { toast.error("Failed to read file"); return }
        const data = await res.json()
        setEditorContent(data.content)
        setEditorPath(entry.path)
        setEditorOpen(true)
      } catch {
        toast.error("Failed to read file")
      }
    } else {
      // Download binary files
      window.open(`/api/servers/${serverId}/files/download?path=${encodeURIComponent(entry.path)}`, "_blank")
    }
  }

  const handleSaveEditor = async (content: string) => {
    try {
      const res = await fetch(`/api/servers/${serverId}/files/write`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: editorPath, content }),
      })
      if (!res.ok) { toast.error("Failed to save file"); return }
      toast.success("File saved")
      setEditorContent(content)
    } catch {
      toast.error("Failed to save file")
    }
  }

  const handleCreate = async () => {
    if (!createName) return
    setCreating(true)
    try {
      const path = currentPath === "/" ? `/${createName}` : `${currentPath}/${createName}`
      const res = await fetch(`/api/servers/${serverId}/files/${createDialog === "dir" ? "mkdir" : "write"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      })
      if (!res.ok) { toast.error(`Failed to create ${createDialog}`); return }
      toast.success(`${createDialog === "dir" ? "Directory" : "File"} created`)
      setCreateDialog(null)
      setCreateName("")
      fetchFiles(currentPath)
    } catch {
      toast.error(`Failed to create ${createDialog}`)
    } finally {
      setCreating(false)
    }
  }

  const handleRename = async () => {
    if (!renameTarget || !renameName) return
    try {
      const dir = renameTarget.path.split("/").slice(0, -1).join("/") || "/"
      const newPath = dir === "/" ? `/${renameName}` : `${dir}/${renameName}`
      const res = await fetch(`/api/servers/${serverId}/files/rename`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPath: renameTarget.path, newPath }),
      })
      if (!res.ok) { toast.error("Failed to rename"); return }
      toast.success("Renamed")
      setRenameTarget(null)
      fetchFiles(currentPath)
    } catch {
      toast.error("Failed to rename")
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/servers/${serverId}/files/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: deleteTarget.path }),
      })
      if (!res.ok) { toast.error("Failed to delete"); return }
      toast.success("Deleted")
      setDeleteTarget(null)
      fetchFiles(currentPath)
    } catch {
      toast.error("Failed to delete")
    } finally {
      setDeleting(false)
    }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File is too large (max 10 MB)")
      if (fileInputRef.current) fileInputRef.current.value = ""
      return
    }
    setUploading(true)
    try {
      // Read as base64 so binary files (images, archives, ...) are uploaded
      // byte-for-byte instead of being mangled through UTF-8 decoding.
      const content = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const result = String(reader.result ?? "")
          resolve(result.slice(result.indexOf(",") + 1))
        }
        reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"))
        reader.readAsDataURL(file)
      })
      const path = currentPath === "/" ? `/${file.name}` : `${currentPath}/${file.name}`
      const res = await fetch(`/api/servers/${serverId}/files/write`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, content, encoding: "base64" }),
      })
      if (!res.ok) { toast.error("Failed to upload"); return }
      toast.success("File uploaded")
      fetchFiles(currentPath)
    } catch {
      toast.error("Failed to upload")
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const pathParts = currentPath.split("/").filter(Boolean)

  if (loading && files.length === 0) {
    return (
      <Card>
        <CardContent className="p-4 space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-48 flex-1" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <WifiOff className="h-10 w-10 mb-3 opacity-30" />
          <p className="text-sm">{error}</p>
          <Button variant="link" onClick={() => fetchFiles(currentPath)} className="mt-2">Try again</Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goBack} disabled={historyIndex === 0}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goForward} disabled={historyIndex >= history.length - 1}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goUp} disabled={currentPath === "/"}>
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => fetchFiles(currentPath)}>
          <RefreshCw className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-1 text-sm text-muted-foreground ml-1">
          <button onClick={() => navigateTo("/")} className="hover:text-foreground transition-colors">/</button>
          {pathParts.map((part, i) => (
            <span key={i} className="flex items-center gap-1">
              <span className="text-muted-foreground">/</span>
              <button
                onClick={() => navigateTo("/" + pathParts.slice(0, i + 1).join("/"))}
                className="hover:text-foreground transition-colors"
              >
                {part}
              </button>
            </span>
          ))}
        </div>
        <div className="flex-1" />
        <input type="file" ref={fileInputRef} onChange={handleUpload} className="hidden" />
        <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Upload className="mr-1 h-3 w-3" />}
          Upload
        </Button>
        <Button variant="outline" size="sm" onClick={() => setCreateDialog("dir")}>
          <FolderPlus className="mr-1 h-3 w-3" />
          New Folder
        </Button>
        <Button variant="outline" size="sm" onClick={() => setCreateDialog("file")}>
          <Plus className="mr-1 h-3 w-3" />
          New File
        </Button>
      </div>

      <Card>
        <div className="max-h-[500px] overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                <th className="text-left font-medium px-4 py-2.5">Name</th>
                <th className="text-right font-medium px-4 py-2.5 w-20">Size</th>
                <th className="text-right font-medium px-4 py-2.5 w-28">Modified</th>
                <th className="text-center font-medium px-4 py-2.5 w-28">Actions</th>
              </tr>
            </thead>
            <tbody>
              {files.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-muted-foreground">
                    <Folder className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">Empty directory</p>
                  </td>
                </tr>
              ) : (
                files.map((entry) => {
                  const Icon = entry.type === "dir" ? Folder : getFileIcon(entry.name)
                  return (
                    <tr
                      key={entry.path}
                      className="border-b last:border-0 hover:bg-muted/50 transition-colors cursor-pointer"
                      onDoubleClick={() => handleOpen(entry)}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Icon className={`h-4 w-4 shrink-0 ${entry.type === "dir" ? "text-blue-500" : "text-muted-foreground"}`} />
                          <span className="font-medium truncate max-w-[300px]">{entry.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right text-muted-foreground text-xs tabular-nums">
                        {formatSize(entry.size)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-muted-foreground text-xs tabular-nums">
                        {entry.modified ? new Date(entry.modified).toLocaleDateString() : "-"}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleOpen(entry) }}>
                            {entry.type === "dir" ? <ChevronRight className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setRenameTarget(entry); setRenameName(entry.name) }}>
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteTarget(entry) }}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <FileEditor
        open={editorOpen}
        onOpenChange={setEditorOpen}
        path={editorPath}
        content={editorContent}
        onSave={handleSaveEditor}
      />

      <Dialog open={!!createDialog} onOpenChange={(o) => { if (!o) setCreateDialog(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>New {createDialog === "dir" ? "Folder" : "File"}</DialogTitle>
            <DialogDescription>
              Create a new {createDialog === "dir" ? "folder" : "file"} in {currentPath}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder={createDialog === "dir" ? "folder-name" : "file.txt"}
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setCreateDialog(null)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating || !createName}>
                {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!renameTarget} onOpenChange={(o) => { if (!o) setRenameTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
            <DialogDescription>Enter a new name for {renameTarget?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input value={renameName} onChange={(e) => setRenameName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleRename()} />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setRenameTarget(null)}>Cancel</Button>
              <Button onClick={handleRename}>Rename</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-destructive" />
              Delete
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <span className="font-medium">{deleteTarget?.name}</span>? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
