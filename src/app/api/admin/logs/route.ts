import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { Prisma } from "@/generated/prisma/client"
import { requireAdmin } from "@/lib/auth-helpers"

const SORTABLE_FIELDS = ["createdAt", "action", "details"] as const
type SortableField = (typeof SORTABLE_FIELDS)[number]

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const url = new URL(request.url)
    const search = url.searchParams.get("search") ?? ""
    const action = url.searchParams.get("action") ?? ""
    const page = Math.max(Number(url.searchParams.get("page")) || 1, 1)
    const sort = url.searchParams.get("sort") ?? "createdAt"
    const order = url.searchParams.get("order") ?? "desc"
    const limit = 30

    const sortField: SortableField = SORTABLE_FIELDS.includes(sort as SortableField)
      ? (sort as SortableField)
      : "createdAt"
    const sortOrder: Prisma.SortOrder = order === "asc" ? "asc" : "desc"

    const where: Prisma.systemLogWhereInput = {}
    if (search) where.details = { contains: search, mode: "insensitive" }
    if (action) where.action = action

    const orderBy = { [sortField]: sortOrder } as Prisma.systemLogOrderByWithRelationInput

    const [items, total] = await Promise.all([
      prisma.systemLog.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.systemLog.count({ where }),
    ])

    return NextResponse.json({ items, total, page, limit })
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
