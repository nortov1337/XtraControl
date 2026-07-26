import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdmin, logSystemAction } from "@/lib/auth-helpers"

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await requireAdmin()
    const { userId } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.name !== undefined) updateData.name = body.name
    if (body.email !== undefined) updateData.email = body.email
    if (body.role !== undefined) {
      updateData.role = body.role
    }
    if (body.banned !== undefined) updateData.banned = body.banned

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    })

    if (body.role) await logSystemAction("role_change", `Changed role of ${user.email} to ${body.role}`, session.user.id, userId)
    if (body.banned !== undefined) await logSystemAction(body.banned ? "user_ban" : "user_unban", `${body.banned ? "Banned" : "Unbanned"} ${user.email}`, session.user.id, userId)

    return NextResponse.json(user)
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await requireAdmin()
    const { userId } = await params

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

    await prisma.user.delete({ where: { id: userId } })
    await logSystemAction("user_delete", `Deleted user ${user.email}`, session.user.id, userId)

    return NextResponse.json({ success: true })
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
