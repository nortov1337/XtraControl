import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { getAllActivity } from "@/lib/activity"

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const url = new URL(request.url)
  const search = url.searchParams.get("search") ?? ""
  const action = url.searchParams.get("action") ?? ""
  const page = Number(url.searchParams.get("page")) || 1
  const limit = 30

  const result = await getAllActivity({
    userId: session.user.id,
    action: action || undefined,
    search: search || undefined,
    limit,
    offset: (page - 1) * limit,
  })

  return NextResponse.json(result)
}
