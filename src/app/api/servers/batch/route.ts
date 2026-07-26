import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { testConnection, exec } from "@/lib/ssh"
import { collectSystemInfo } from "@/lib/server-info"
import { logActivity } from "@/lib/activity"

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { action, serverIds } = body
  if (!action || !serverIds?.length) {
    return NextResponse.json({ error: "action and serverIds required" }, { status: 400 })
  }

  const servers = await prisma.server.findMany({
    where: { id: { in: serverIds }, userId: session.user.id },
  })

  const results = await Promise.allSettled(
    servers.map(async (server) => {
      const startTime = Date.now()
      try {
        switch (action) {
          case "check": {
            const online = await testConnection(server)
            await prisma.server.update({ where: { id: server.id }, data: { status: online ? "online" : "offline" } })
            return { serverId: server.id, serverName: server.name, status: online ? "online" : "offline", duration: Date.now() - startTime, result: online ? "Online" : "Offline" }
          }
          case "refresh": {
            const online = await testConnection(server)
            if (!online) {
              await prisma.server.update({ where: { id: server.id }, data: { status: "offline" } })
              return { serverId: server.id, serverName: server.name, status: "offline", duration: Date.now() - startTime, result: "Offline" }
            }
            const info = await collectSystemInfo(server)
            await prisma.server.update({ where: { id: server.id }, data: { status: "online", lastSeen: new Date(), systemInfo: info as object, lastInfoUpdate: new Date() } })
            return { serverId: server.id, serverName: server.name, status: "online", duration: Date.now() - startTime, result: "Info updated" }
          }
          case "reboot": {
            await exec(server, "sudo reboot")
            await prisma.server.update({ where: { id: server.id }, data: { status: "offline" } })
            await logActivity(session!.user.id, "reboot", `Rebooted ${server.name} (mass)`, server.id)
            return { serverId: server.id, serverName: server.name, status: "offline", duration: Date.now() - startTime, result: "Reboot command sent" }
          }
          case "shutdown": {
            await exec(server, "sudo shutdown -h now")
            await prisma.server.update({ where: { id: server.id }, data: { status: "offline" } })
            await logActivity(session!.user.id, "shutdown", `Shutdown ${server.name} (mass)`, server.id)
            return { serverId: server.id, serverName: server.name, status: "offline", duration: Date.now() - startTime, result: "Shutdown command sent" }
          }
          case "command": {
            const command = body.command as string
            if (!command) throw new Error("Command required")
            const result = await exec(server, command)
            await logActivity(session!.user.id, "command", `Mass exec on ${server.name}: ${command.substring(0, 100)}`, server.id)
            return { serverId: server.id, serverName: server.name, status: result.code === 0 ? "success" : "error", duration: Date.now() - startTime, result: result.stdout.substring(0, 200) || result.stderr.substring(0, 200) }
          }
          default:
            throw new Error(`Unknown action: ${action}`)
        }
      } catch (e) {
        return { serverId: server.id, serverName: server.name, status: "error", duration: Date.now() - startTime, result: "", error: String(e) }
      }
    })
  )

  const formatted = results.map((r) => {
    if (r.status === "fulfilled") return r.value
    return { serverId: "unknown", serverName: "unknown", status: "error", duration: 0, result: "", error: String(r.reason) }
  })

  return NextResponse.json({ results: formatted })
}
