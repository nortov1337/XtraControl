import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { logActivity } from "@/lib/activity"

export async function GET(
  _request: NextRequest,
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

  return NextResponse.json(server)
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json()

  const existing = await prisma.server.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const server = await prisma.server.update({
    where: { id },
    data: {
      name: body.name,
      description: body.description || null,
      ip: body.ip,
      port: body.port,
      username: body.username,
      authType: body.authType,
      password: body.password || null,
      sshKey: body.sshKey || null,
    },
  })

  await logActivity(session.user.id, "update", `Updated server "${server.name}"`, id)

  return NextResponse.json(server)
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const existing = await prisma.server.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  await prisma.server.delete({ where: { id } })

  await logActivity(session.user.id, "delete", `Deleted server "${existing.name}"`)

  return NextResponse.json({ success: true })
}
