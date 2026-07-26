import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { testConnection } from "@/lib/ssh"
import { logActivity } from "@/lib/activity"

export async function POST(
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

  await prisma.server.update({
    where: { id },
    data: {
      status: online ? "online" : "offline",
      lastSeen: online ? new Date() : undefined,
      lastInfoUpdate: online ? new Date() : undefined,
    },
  })

  await logActivity(
    session.user.id,
    "check",
    `Checked "${server.name}" — ${online ? "online" : "offline"}`,
    id
  )

  return NextResponse.json({ status: online ? "online" : "offline" })
}
