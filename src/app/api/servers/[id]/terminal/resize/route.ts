import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { resizeSession } from "@/lib/terminal"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authSession = await auth.api.getSession({ headers: await headers() })
  if (!authSession?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { sessionId, cols, rows } = body

  if (!sessionId || !cols || !rows) {
    return NextResponse.json({ error: "sessionId, cols, rows required" }, { status: 400 })
  }

  try {
    resizeSession(sessionId, cols, rows)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Session not found" }, { status: 404 })
  }
}
