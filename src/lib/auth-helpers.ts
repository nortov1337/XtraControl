import { auth } from "./auth"
import { prisma } from "./db"
import { headers } from "next/headers"

export async function getSession() {
  return auth.api.getSession({ headers: await headers() })
}

export async function requireAuth() {
  const session = await getSession()
  if (!session?.user) {
    throw new Error("Unauthorized")
  }
  return session
}

export async function getUserRole(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, banned: true } })
  if (user?.banned) throw new Error("Banned")
  return user?.role ?? "user"
}

export async function requireAdmin() {
  const session = await requireAuth()
  const userRole = await getUserRole(session.user.id)
  if (userRole !== "admin") {
    throw new Error("Forbidden")
  }
  return session
}

export async function isAdmin() {
  try {
    const session = await requireAuth()
    const userRole = await getUserRole(session.user.id)
    return userRole === "admin"
  } catch {
    return false
  }
}

export async function logSystemAction(
  action: string,
  details?: string,
  userId?: string,
  targetId?: string
) {
  await prisma.systemLog.create({
    data: {
      action,
      details,
      userId: userId ?? null,
      targetId,
    },
  })
}
