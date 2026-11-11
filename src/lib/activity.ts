import { prisma } from "./db"
import { Prisma } from "@/generated/prisma/client"

export async function logActivity(
  userId: string,
  action: string,
  details?: string,
  serverId?: string
) {
  await prisma.activityLog.create({
    data: {
      userId,
      action,
      details,
      serverId,
    },
  })
}

export async function getRecentActivity(userId: string, limit = 10) {
  return prisma.activityLog.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  })
}

export async function getAllActivity(params: {
  userId?: string
  action?: string
  search?: string
  limit?: number
  offset?: number
}) {
  const where: Prisma.activityLogWhereInput = {}
  if (params.userId) where.userId = params.userId
  if (params.action) where.action = params.action
  if (params.search) {
    where.OR = [
      { details: { contains: params.search, mode: "insensitive" } },
    ]
  }

  const [items, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: params.limit ?? 50,
      skip: params.offset ?? 0,
      include: {
        server: { select: { name: true } },
      },
    }),
    prisma.activityLog.count({ where }),
  ])

  return { items, total }
}
