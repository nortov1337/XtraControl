import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { logActivity } from "@/lib/activity"
import { toClientServer } from "@/lib/servers"

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const servers = await prisma.server.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(servers.map(toClientServer))
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()

  const server = await prisma.server.create({
    data: {
      name: body.name,
      description: body.description || null,
      ip: body.ip,
      port: body.port,
      username: body.username,
      authType: body.authType,
      password: body.password || null,
      sshKey: body.sshKey || null,
      userId: session.user.id,
    },
  })

  await logActivity(session.user.id, "create", `Added server "${server.name}"`, server.id)

  return NextResponse.json(toClientServer(server), { status: 201 })
}
