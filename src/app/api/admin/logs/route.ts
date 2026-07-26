import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/auth-helpers"

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const url = new URL(request.url)
    const search = url.searchParams.get("search") ?? ""
    const action = url.searchParams.get("action") ?? ""
    const page = Number(url.searchParams.get("page")) || 1
    const sort = url.searchParams.get("sort") ?? "createdAt"
    const order = url.searchParams.get("order") ?? "desc"
    const limit = 30

    const where: Record<string, unknown> = {}
    if (search) where.details = { contains: search, mode: "insensitive" }
    if (action) where.action = action

    const [items, total] = await Promise.all([
      prisma.systemLog.findMany({
        where: where as any,
        orderBy: { [sort]: order } as any,
        skip: (page - 1) * limit,
        take: limit,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.systemLog.count({ where: where as any }),
    ])

    return NextResponse.json({ items, total, page, limit })
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
