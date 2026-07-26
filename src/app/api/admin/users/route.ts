import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/auth-helpers"

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const url = new URL(request.url)
    const search = url.searchParams.get("search") ?? ""
    const role = url.searchParams.get("role") ?? ""
    const page = Number(url.searchParams.get("page")) || 1
    const sort = url.searchParams.get("sort") ?? "createdAt"
    const order = url.searchParams.get("order") ?? "desc"
    const limit = 20

    const where: Record<string, unknown> = {}
    if (search) where.OR = [{ name: { contains: search, mode: "insensitive" } }, { email: { contains: search, mode: "insensitive" } }]
    if (role) where.role = role

    const orderBy = { [sort]: order }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: where as any,
        orderBy: orderBy as any,
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true, name: true, email: true, role: true, banned: true, createdAt: true, updatedAt: true, _count: { select: { servers: true } } },
      }),
      prisma.user.count({ where: where as any }),
    ])

    return NextResponse.json({ users, total, page, limit })
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
