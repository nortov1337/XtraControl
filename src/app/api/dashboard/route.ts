import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { getRecentActivity } from "@/lib/activity"

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const servers = await prisma.server.findMany({
    where: { userId: session.user.id },
  })

  const onlineCount = servers.filter((s) => s.status === "online").length
  const offlineCount = servers.filter((s) => s.status === "offline").length

  const onlineServers = servers.filter((s) => s.status === "online" && s.systemInfo)
  let avgCpu = 0
  let avgRam = 0
  if (onlineServers.length > 0) {
    const infoList = onlineServers.map((s) => s.systemInfo as { cpuUsage?: number; ramPercent?: number })
    avgCpu = Math.round(
      infoList.reduce((sum, i) => sum + (i.cpuUsage ?? 0), 0) / infoList.length
    )
    avgRam = Math.round(
      infoList.reduce((sum, i) => sum + (i.ramPercent ?? 0), 0) / infoList.length
    )
  }

  const lastActivity = await prisma.activityLog.findFirst({
    where: { userId: session.user.id, action: { in: ["command", "connect"] } },
    orderBy: { createdAt: "desc" },
  })

  const recentActivity = await getRecentActivity(session.user.id)

  return NextResponse.json({
    totalServers: servers.length,
    onlineCount,
    offlineCount,
    avgCpu,
    avgRam,
    lastCommand: lastActivity?.details ?? null,
    lastSeen: lastActivity?.createdAt.toISOString() ?? null,
    recentActivity,
  })
}
