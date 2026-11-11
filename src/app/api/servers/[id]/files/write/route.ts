import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { writeFile, writeFileBuffer, createFile } from "@/lib/sftp"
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
  const { path, content, encoding } = body

  if (!path) return NextResponse.json({ error: "Path required" }, { status: 400 })

  try {
    if (content !== undefined) {
      if (typeof content !== "string") {
        return NextResponse.json({ error: "Content must be a string" }, { status: 400 })
      }
      if (encoding === "base64") {
        await writeFileBuffer(server, path, Buffer.from(content, "base64"))
      } else {
        await writeFile(server, path, content)
      }
    } else {
      await createFile(server, path)
    }
    await logActivity(session.user.id, "file_write", `Saved file ${path}`, id)
    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
