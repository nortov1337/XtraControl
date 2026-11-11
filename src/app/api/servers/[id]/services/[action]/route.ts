import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { testConnection } from "@/lib/ssh"
import { serviceAction } from "@/lib/monitoring"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; action: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id, action } = await params
  const server = await prisma.server.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!server) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  if (!["start", "stop", "restart"].includes(action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  }

  const body = await request.json()
  const serviceName = body.name as string

  if (!serviceName) {
    return NextResponse.json({ error: "Service name is required" }, { status: 400 })
  }

  if (!/^[a-zA-Z0-9@._:-]+$/.test(serviceName)) {
    return NextResponse.json({ error: "Invalid service name" }, { status: 400 })
  }

  const online = await testConnection(server)
  if (!online) {
    return NextResponse.json({ error: "Server is offline" }, { status: 503 })
  }

  try {
    const success = await serviceAction(server, serviceName, action as "start" | "stop" | "restart")
    if (!success) {
      return NextResponse.json({ error: `Failed to ${action} service` }, { status: 500 })
    }
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : `Failed to ${action} service` },
      { status: 500 }
    )
  }

  return NextResponse.json({ success: true })
}
