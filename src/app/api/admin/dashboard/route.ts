import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/auth-helpers"

export async function GET() {
  try {
    const session = await requireAdmin()

    const [
      totalUsers,
      totalServers,
      onlineServers,
      offlineServers,
      totalCommands,
      onlineUsers,
      recentUsers,
      recentLogs,
      commandsToday,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.server.count(),
      prisma.server.count({ where: { status: "online" } }),
      prisma.server.count({ where: { status: "offline" } }),
      prisma.commandHistory.count(),
      prisma.session.count({ where: { expiresAt: { gt: new Date() } } }),
      prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
      prisma.systemLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.commandHistory.count({
        where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      }),
    ])

    return NextResponse.json({
      totalUsers,
      totalServers,
      onlineServers,
      offlineServers,
      onlineUsers,
      totalCommands,
      commandsToday,
      recentUsers,
      recentLogs,
    })
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
