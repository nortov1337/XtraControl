import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { testConnection } from "@/lib/ssh"
import { collectMonitoringData } from "@/lib/monitoring"

export async function GET(
  _request: Request,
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

  const online = await testConnection(server)
  if (!online) {
    return NextResponse.json({ error: "Server is offline" }, { status: 503 })
  }

  const data = await collectMonitoringData(server)

  return NextResponse.json(data)
}
