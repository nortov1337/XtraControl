import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdmin, logSystemAction } from "@/lib/auth-helpers"
import { toClientServer } from "@/lib/servers"

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ serverId: string }> }
) {
  try {
    const session = await requireAdmin()
    const { serverId } = await params
    const body = await request.json()

    const server = await prisma.server.findUnique({ where: { id: serverId } })
    if (!server) return NextResponse.json({ error: "Not found" }, { status: 404 })

    const updated = await prisma.server.update({
      where: { id: serverId },
      data: {
        name: body.name ?? server.name,
        description: body.description !== undefined ? body.description : server.description,
        ip: body.ip ?? server.ip,
        port: body.port ?? server.port,
        username: body.username ?? server.username,
      },
    })

    await logSystemAction("server_update", `Updated server ${updated.name}`, session.user.id, serverId)
    return NextResponse.json(toClientServer(updated))
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ serverId: string }> }
) {
  try {
    const session = await requireAdmin()
    const { serverId } = await params
    const server = await prisma.server.findUnique({ where: { id: serverId } })
    if (!server) return NextResponse.json({ error: "Not found" }, { status: 404 })

    await prisma.server.delete({ where: { id: serverId } })
    await logSystemAction("server_delete", `Deleted server ${server.name}`, session.user.id, serverId)

    return NextResponse.json({ success: true })
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
