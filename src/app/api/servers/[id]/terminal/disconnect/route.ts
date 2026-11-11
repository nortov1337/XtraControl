import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { closeSession, getOwnedSession } from "@/lib/terminal"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authSession = await auth.api.getSession({ headers: await headers() })
  if (!authSession?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json()
  const { sessionId } = body

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId required" }, { status: 400 })
  }

  if (!getOwnedSession(sessionId, authSession.user.id, id)) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 })
  }

  closeSession(sessionId)
  return NextResponse.json({ success: true })
}
