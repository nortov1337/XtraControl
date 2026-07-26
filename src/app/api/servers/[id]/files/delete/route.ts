import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { deleteFile } from "@/lib/sftp"
import { logActivity } from "@/lib/activity"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const server = await prisma.server.findFirst({ where: { id, userId: session.user.id } })
  if (!server) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await request.json()
  const { path } = body
  if (!path) return NextResponse.json({ error: "Path required" }, { status: 400 })

  try {
    await deleteFile(server, path)
    await logActivity(session.user.id, "file_delete", `Deleted ${path}`, id)
    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
