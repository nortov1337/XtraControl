import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { testConnection } from "@/lib/ssh"
import { killProcess } from "@/lib/monitoring"

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; pid: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id, pid } = await params
  const processId = Number.parseInt(pid, 10)

  if (!Number.isInteger(processId) || processId <= 0) {
    return NextResponse.json({ error: "Invalid PID" }, { status: 400 })
  }

  const server = await prisma.server.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!server) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const online = await testConnection(server)
  if (!online) {
    return NextResponse.json({ error: "Server is offline" }, { status: 503 })
  }

  const success = await killProcess(server, processId)
  if (!success) {
    return NextResponse.json({ error: "Failed to kill process" }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
