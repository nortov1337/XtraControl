import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { writeInput, getOwnedSession } from "@/lib/terminal"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json()
  const { sessionId, input } = body

  if (!sessionId || input === undefined) {
    return NextResponse.json({ error: "sessionId and input required" }, { status: 400 })
  }

  try {
    if (!getOwnedSession(sessionId, session.user.id, id)) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 })
    }
    writeInput(sessionId, input)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Session not found" }, { status: 404 })
  }
}
