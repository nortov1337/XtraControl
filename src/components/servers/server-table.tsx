"use client"

import { useState } from "react"
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Search, Plus, ArrowUpDown, Wifi, WifiOff, Server, CheckSquare, Square } from "lucide-react"
import { motion } from "framer-motion"
import { ServerContextMenu } from "./context-menu/server-context-menu"
import type { Server as ServerRow } from "@/types/server"

interface ServerTableProps {
  servers: ServerRow[]
  selectedIds?: Set<string>
  onSelectAll?: (checked: boolean) => void
  onSelectOne?: (id: string, checked: boolean) => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
  onAdd: () => void
  onOpen: (id: string) => void
  onCheck: (id: string) => void
  onRefresh: (id: string) => void
  onCommand: (id: string) => void
  onReboot: (id: string) => void
  onShutdown: (id: string) => void
}

export function ServerTable({
  servers,
  selectedIds,
  onSelectAll,
  onSelectOne,
  onEdit,
  onDelete,
  onAdd,
  onOpen,
  onCheck,
  onRefresh,
  onCommand,
  onReboot,
  onShutdown,
}: ServerTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [contextMenu, setContextMenu] = useState<{
    x: number
    y: number
    serverId: string
  } | null>(null)

  const columns: ColumnDef<ServerRow>[] = [
    {
      id: "select",
      header: () => (
        <button
          onClick={(e) => { e.stopPropagation(); onSelectAll?.(!selectedIds || selectedIds.size !== servers.length) }}
          className="flex items-center"
        >
          {selectedIds && selectedIds.size === servers.length ? (
            <CheckSquare className="h-4 w-4" />
          ) : (
            <Square className="h-4 w-4" />
          )}
        </button>
      ),
      cell: ({ row }) => (
        <button
          onClick={(e) => { e.stopPropagation(); onSelectOne?.(row.original.id, !selectedIds?.has(row.original.id)) }}
          className="flex items-center"
        >
          {selectedIds?.has(row.original.id) ? (
            <CheckSquare className="h-4 w-4 text-primary" />
          ) : (
            <Square className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
      ),
      enableSorting: false,
    },
    {
      accessorKey: "status",
      header: () => (
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          St.
        </span>
      ),
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        return (
          <div className="flex items-center">
            {status === "online" ? (
              <Wifi className="h-4 w-4 text-emerald-500" />
            ) : (
              <WifiOff className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
        )
      },
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Name
          <ArrowUpDown className="h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.getValue("name")}</p>
          {row.original.description && (
            <p className="text-xs text-muted-foreground truncate max-w-[200px]">
              {row.original.description}
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "ip",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          IP Address
          <ArrowUpDown className="h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => (
        <code className="rounded bg-muted px-2 py-0.5 text-xs font-mono">
          {row.getValue("ip")}
        </code>
      ),
    },
    {
      accessorKey: "port",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Port
          <ArrowUpDown className="h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="text-sm">{row.getValue("port")}</span>,
    },
    {
      accessorKey: "authType",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Auth
          <ArrowUpDown className="h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => {
        const auth = row.getValue("authType") as string
        return (
          <Badge variant={auth === "ssh-key" ? "default" : "secondary"}>
            {auth === "ssh-key" ? "SSH Key" : "Password"}
          </Badge>
        )
      },
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Added
          <ArrowUpDown className="h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => {
        const date = new Date(row.getValue("createdAt"))
        return (
          <span className="text-sm text-muted-foreground">
            {date.toLocaleDateString()}
          </span>
        )
      },
    },
  ]

  const table = useReactTable({
    data: servers,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { sorting, columnFilters },
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search servers..."
            value={
              (table.getColumn("name")?.getFilterValue() as string) ?? ""
            }
            onChange={(e) =>
              table.getColumn("name")?.setFilterValue(e.target.value)
            }
            className="pl-9 h-9"
          />
        </div>
        <Button onClick={onAdd} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" />
          Add Server
        </Button>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row, i) => (
                <motion.tr
                  key={row.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02, duration: 0.15 }}
                  className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted cursor-pointer"
                  onClick={() => onOpen(row.original.id)}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    setContextMenu({
                      x: e.clientX,
                      y: e.clientY,
                      serverId: row.original.id,
                    })
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </motion.tr>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-32 text-center"
                >
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Server className="h-8 w-8 opacity-30" />
                    <p className="text-sm">No servers found</p>
                    <p className="text-xs">
                      Add your first server to get started.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {table.getPageCount() > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {table.getState().pagination.pageIndex + 1} of{" "}
            {table.getPageCount()}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {contextMenu && (
        <ServerContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          open={!!contextMenu}
          onClose={() => setContextMenu(null)}
          onOpen={() => onOpen(contextMenu.serverId)}
          onCheck={() => onCheck(contextMenu.serverId)}
          onRefresh={() => onRefresh(contextMenu.serverId)}
          onCommand={() => onCommand(contextMenu.serverId)}
          onReboot={() => onReboot(contextMenu.serverId)}
          onShutdown={() => onShutdown(contextMenu.serverId)}
          onEdit={() => onEdit(contextMenu.serverId)}
          onDelete={() => onDelete(contextMenu.serverId)}
        />
      )}
    </div>
  )
}
