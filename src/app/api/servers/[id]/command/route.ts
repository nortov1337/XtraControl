import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { testConnection, exec } from "@/lib/ssh"
import { logActivity } from "@/lib/activity"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const server = await prisma.server.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!server) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const body = await request.json()
  const command = body.command as string

  if (!command || typeof command !== "string") {
    return NextResponse.json({ error: "Command is required" }, { status: 400 })
  }

  const online = await testConnection(server)
  if (!online) {
    await prisma.server.update({
      where: { id },
      data: { status: "offline" },
    })
    return NextResponse.json({ error: "Server is offline" }, { status: 503 })
  }

  await prisma.server.update({
    where: { id },
    data: { status: "online", lastSeen: new Date() },
  })

  const startTime = Date.now()
  const result = await exec(server, command)
  const duration = Date.now() - startTime

  await logActivity(
    session.user.id,
    "command",
    `Executed on "${server.name}": ${command.substring(0, 100)}`,
    id
  )

  await prisma.commandHistory.create({
    data: {
      command,
      serverId: id,
      userId: session.user.id,
      username: session.user.name ?? session.user.email ?? "unknown",
      exitCode: result.code,
      duration,
      success: result.code === 0,
    },
  })

  return NextResponse.json({
    stdout: result.stdout,
    stderr: result.stderr,
    code: result.code,
    duration,
  })
}
