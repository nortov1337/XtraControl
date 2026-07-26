"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Save, Search, X, Loader2 } from "lucide-react"

interface FileEditorProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  path: string
  content: string
  onSave: (content: string) => Promise<void>
}

const KEYWORDS: Record<string, string[]> = {
  js: ["const", "let", "var", "function", "return", "import", "export", "from", "async", "await", "class", "new", "this", "if", "else", "for", "while", "do", "switch", "case", "break", "continue", "try", "catch", "finally", "throw", "typeof", "instanceof", "in", "of", "null", "undefined", "true", "false", "require", "module", "exports"],
  ts: ["const", "let", "var", "function", "return", "import", "export", "from", "async", "await", "class", "new", "this", "if", "else", "for", "while", "do", "switch", "case", "break", "continue", "try", "catch", "finally", "throw", "typeof", "instanceof", "in", "of", "null", "undefined", "true", "false", "interface", "type", "enum", "implements", "extends", "abstract", "readonly", "public", "private", "protected", "static"],
  py: ["def", "class", "return", "import", "from", "as", "if", "elif", "else", "for", "while", "break", "continue", "try", "except", "finally", "raise", "with", "as", "pass", "None", "True", "False", "and", "or", "not", "in", "is", "lambda", "yield", "async", "await"],
  go: ["func", "return", "import", "package", "if", "else", "for", "range", "switch", "case", "break", "continue", "go", "defer", "select", "chan", "map", "struct", "interface", "type", "var", "const", "nil", "true", "false"],
  rs: ["fn", "let", "mut", "return", "if", "else", "for", "while", "loop", "match", "break", "continue", "struct", "enum", "impl", "trait", "use", "mod", "pub", "self", "super", "crate", "where", "as", "in", "ref", "move", "async", "await", "true", "false", "Some", "None", "Ok", "Err"],
  sh: ["if", "then", "else", "elif", "fi", "for", "while", "do", "done", "case", "esac", "return", "exit", "function", "local", "export", "source", "echo", "printf", "read", "set", "unset", "declare"],
}

function getLanguage(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? ""
  const langMap: Record<string, string> = {
    js: "javascript", jsx: "javascript", ts: "typescript", tsx: "typescript",
    py: "python", rb: "ruby", go: "go", rs: "rust", java: "java",
    c: "c", cpp: "cpp", h: "c", hpp: "cpp", cs: "csharp",
    php: "php", swift: "swift", kt: "kotlin", scala: "scala",
    html: "html", css: "css", scss: "scss", less: "less",
    json: "json", xml: "xml", yml: "yaml", yaml: "yaml",
    md: "markdown", sql: "sql", sh: "bash", bash: "bash",
    dockerfile: "dockerfile", makefile: "makefile",
  }
  if (filename.toUpperCase() === "DOCKERFILE") return "dockerfile"
  if (filename.toUpperCase() === "MAKEFILE") return "makefile"
  return langMap[ext] ?? "text"
}

function getKeywords(filename: string): string[] {
  const ext = filename.split(".").pop()?.toLowerCase() ?? ""
  return KEYWORDS[ext] ?? []
}

function highlightCode(code: string, filename: string): React.ReactNode[] {
  const lang = getLanguage(filename)
  const keywords = getKeywords(filename)
  const lines = code.split("\n")

  return lines.map((line, lineIdx) => {
    const tokens: React.ReactNode[] = []
    let remaining = line

    const patterns: { regex: RegExp; class: string; priority: number }[] = [
      { regex: /\/\/.*$/g, class: "comment", priority: 1 },
      { regex: /\/\*[\s\S]*?\*\//g, class: "comment", priority: 1 },
      { regex: /"[^"]*"/g, class: "string", priority: 2 },
      { regex: /'[^']*'/g, class: "string", priority: 2 },
      { regex: /`[^`]*`/g, class: "string", priority: 2 },
      { regex: /\b\d+\.?\d*\b/g, class: "number", priority: 3 },
    ]

    if (keywords.length > 0) {
      patterns.push({ regex: new RegExp(`\\b(${keywords.join("|")})\\b`, "g"), class: "keyword", priority: 4 })
    }

    const allMatches: { start: number; end: number; text: string; className: string; priority: number }[] = []

    for (const pattern of patterns) {
      let match: RegExpExecArray | null
      const regex = new RegExp(pattern.regex.source, "g")
      while ((match = regex.exec(line)) !== null) {
        allMatches.push({ start: match.index, end: match.index + match[0].length, text: match[0], className: pattern.class, priority: pattern.priority })
      }
    }

    allMatches.sort((a, b) => a.start - b.start || a.priority - b.priority)

    const merged: typeof allMatches = []
    for (const m of allMatches) {
      if (merged.length > 0 && m.start < merged[merged.length - 1].end) {
        const last = merged[merged.length - 1]
        if (m.priority < last.priority) {
          merged[merged.length - 1] = m
        }
        continue
      }
      merged.push(m)
    }

    let lastEnd = 0
    for (const m of merged) {
      if (m.start > lastEnd) {
        tokens.push(<span key={`${lineIdx}-${lastEnd}`}>{escapeHtml(line.slice(lastEnd, m.start))}</span>)
      }
      tokens.push(<span key={`${lineIdx}-${m.start}`} className={`hl-${m.className}`}>{escapeHtml(m.text)}</span>)
      lastEnd = m.end
    }
    if (lastEnd < line.length) {
      tokens.push(<span key={`${lineIdx}-${lastEnd}`}>{escapeHtml(line.slice(lastEnd))}</span>)
    }

    return tokens.length > 0 ? tokens : <span key={lineIdx}>{" "}</span>
  })
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

export function FileEditor({ open, onOpenChange, path, content: initialContent, onSave }: FileEditorProps) {
  const [content, setContent] = useState(initialContent)
  const [saving, setSaving] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [replaceQuery, setReplaceQuery] = useState("")
  const [searchResults, setSearchResults] = useState<number[]>([])
  const [currentMatch, setCurrentMatch] = useState(0)
  const [lineCount, setLineCount] = useState(1)
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const displayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setContent(initialContent)
    setLineCount(initialContent.split("\n").length)
  }, [initialContent])

  useEffect(() => {
    if (open) {
      setLineCount(content.split("\n").length)
    }
  }, [open, content])

  const handleSave = async () => {
    setSaving(true)
    await onSave(content)
    setSaving(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault()
      handleSave()
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "f") {
      e.preventDefault()
      setShowSearch(!showSearch)
    }
  }

  const performSearch = useCallback((query: string) => {
    if (!query) { setSearchResults([]); return }
    const lines = content.split("\n")
    const results: number[] = []
    lines.forEach((line, i) => {
      if (line.toLowerCase().includes(query.toLowerCase())) results.push(i + 1)
    })
    setSearchResults(results)
    setCurrentMatch(0)
  }, [content])

  useEffect(() => {
    performSearch(searchQuery)
  }, [searchQuery, performSearch])

  const handleReplace = () => {
    if (!searchQuery) return
    const newContent = content.replaceAll(searchQuery, replaceQuery)
    setContent(newContent)
    performSearch(searchQuery)
  }

  const handleScroll = () => {
    if (displayRef.current && editorRef.current) {
      displayRef.current.scrollTop = editorRef.current.scrollTop
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl h-[80vh] flex flex-col p-0 gap-0">
        <DialogHeader className="flex flex-row items-center justify-between px-4 py-2.5 border-b shrink-0">
          <div className="flex items-center gap-3">
            <DialogTitle className="text-sm font-medium">{path}</DialogTitle>
            <span className="text-xs text-muted-foreground">{lineCount} lines</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowSearch(!showSearch)}>
              <Search className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Save className="mr-1 h-3 w-3" />}
              Save
            </Button>
          </div>
        </DialogHeader>

        {showSearch && (
          <div className="flex items-center gap-2 px-4 py-2 border-b shrink-0">
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 text-xs flex-1"
            />
            <Input
              placeholder="Replace with..."
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              className="h-8 text-xs flex-1"
            />
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleReplace}>
              Replace
            </Button>
            {searchResults.length > 0 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {currentMatch + 1}/{searchResults.length}
              </span>
            )}
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowSearch(false)}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        <div className="flex-1 flex overflow-hidden relative">
          <div
            ref={displayRef}
            className="flex-1 overflow-auto font-mono text-sm leading-relaxed relative"
          >
            <div className="flex">
              <div className="select-none text-right pr-3 pl-2 py-0 text-xs text-muted-foreground/50 border-r bg-muted/30 leading-relaxed pointer-events-none min-w-[3rem]">
                {Array.from({ length: lineCount }).map((_, i) => (
                  <div key={i} className="leading-relaxed">{i + 1}</div>
                ))}
              </div>
              <pre className="flex-1 px-3 py-0 leading-relaxed whitespace-pre overflow-hidden pointer-events-none">
                {content.split("\n").map((line, i) => (
                  <div key={i} className="leading-relaxed" data-line={i + 1}>
                    {highlightCode(line, path)}
                  </div>
                ))}
              </pre>
            </div>
            <textarea
              ref={editorRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              onScroll={handleScroll}
              className="absolute inset-0 w-full h-full opacity-0 resize-none cursor-text font-mono text-sm leading-relaxed"
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
            />
          </div>
        </div>

        <style jsx>{`
          .hl-comment { color: #6a9955; }
          .hl-string { color: #ce9178; }
          .hl-number { color: #b5cea8; }
          .hl-keyword { color: #569cd6; }

          :global(.dark) .hl-comment { color: #6a9955; }
          :global(.dark) .hl-string { color: #ce9178; }
          :global(.dark) .hl-number { color: #b5cea8; }
          :global(.dark) .hl-keyword { color: #569cd6; }

          :global(.light) .hl-comment { color: #008000; }
          :global(.light) .hl-string { color: #a31515; }
          :global(.light) .hl-number { color: #098658; }
          :global(.light) .hl-keyword { color: #0000ff; }
        `}</style>
      </DialogContent>
    </Dialog>
  )
}
