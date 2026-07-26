import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { headers } from "next/headers"
import { testConnection, exec } from "@/lib/ssh"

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
  if (!online) {
    await prisma.server.update({
      where: { id },
      data: { status: "offline" },
    })
    return NextResponse.json({ error: "Server is offline" }, { status: 503 })
  }

  await exec(server, "sudo shutdown -h now")

  await prisma.server.update({
    where: { id },
    data: { status: "offline" },
  })

  return NextResponse.json({ success: true })
}
