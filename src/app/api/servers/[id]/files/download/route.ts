import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { readFile } from "@/lib/sftp"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const server = await prisma.server.findFirst({ where: { id, userId: session.user.id } })
  if (!server) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const url = new URL(_request.url)
  const path = url.searchParams.get("path") ?? ""
  if (!path) return NextResponse.json({ error: "Path required" }, { status: 400 })

  try {
    const content = await readFile(server, path)
    const filename = path.split("/").pop() ?? "file"
    return new NextResponse(content, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
