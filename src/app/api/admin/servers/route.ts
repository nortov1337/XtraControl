import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/auth-helpers"

export async function GET() {
  try {
    await requireAdmin()
    const servers = await prisma.server.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, description: true, ip: true, port: true, username: true, status: true, createdAt: true, user: { select: { id: true, name: true, email: true } } },
    })
    return NextResponse.json(servers)
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
