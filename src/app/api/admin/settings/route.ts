import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdmin, logSystemAction } from "@/lib/auth-helpers"

export async function GET() {
  try {
    await requireAdmin()
    const settings = await prisma.panelSetting.findMany()
    const map: Record<string, string> = {}
    for (const s of settings) map[s.key] = s.value
    return NextResponse.json(map)
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireAdmin()
    const body = await request.json()

    for (const [key, value] of Object.entries(body)) {
      await prisma.panelSetting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      })
    }

    await logSystemAction("settings_update", "Panel settings updated", session.user.id)

    return NextResponse.json({ success: true })
  } catch (e) {
    const msg = (e as Error).message
    if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
