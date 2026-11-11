import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { logActivity } from "@/lib/activity"
import { toClientServer } from "@/lib/servers"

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

  return NextResponse.json(toClientServer(server))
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
  const existing = await prisma.server.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const body = await request.json()
  const authType = body.authType ?? existing.authType

  const data: {
    name: string
    description: string | null
    ip: string
    port: number
    username: string
    authType: string
    password?: string | null
    sshKey?: string | null
  } = {
    name: body.name,
    description: body.description || null,
    ip: body.ip,
    port: body.port,
    username: body.username,
    authType,
  }

  // Only replace credentials that were actually submitted. Editing a server
  // without touching the password/key fields must keep the stored secrets.
  if (authType === "password") {
    data.sshKey = null
    if (body.password) data.password = body.password
  } else if (authType === "ssh-key") {
    data.password = null
    if (body.sshKey) data.sshKey = body.sshKey
  }

  const server = await prisma.server.update({
    where: { id },
    data,
  })

  await logActivity(session.user.id, "update", `Updated server "${server.name}"`, id)

  return NextResponse.json(toClientServer(server))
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
