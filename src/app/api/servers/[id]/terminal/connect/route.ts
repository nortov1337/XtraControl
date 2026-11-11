import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { createSession } from "@/lib/terminal"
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

  const body = await request.json().catch(() => ({}))
  const cols = body.cols ?? 80
  const rows = body.rows ?? 24

  try {
    const sessionId = await createSession(
      server,
      { userId: session.user.id, serverId: id },
      cols,
      rows
    )

    await prisma.server.update({
      where: { id },
      data: { status: "online", lastSeen: new Date() },
    })

    await logActivity(session.user.id, "connect", `Connected to "${server.name}"`, id)

    return NextResponse.json({ sessionId })
  } catch (err) {
    await prisma.server.update({
      where: { id },
      data: { status: "offline" },
    })
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Connection failed" },
      { status: 503 }
    )
  }
}
