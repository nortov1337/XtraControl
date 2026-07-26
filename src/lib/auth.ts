import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { prisma } from "./db"
import { nextCookies } from "better-auth/next-js"

async function log(action: string, details: string, userId?: string) {
  await prisma.systemLog.create({ data: { action, details, userId: userId ?? null } }).catch(() => {})
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  user: {
    changeEmail: {
      enabled: true,
    },
    deleteUser: {
      enabled: true,
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await log("registration", `User registered: ${user.email}`, user.id)
        },
      },
    },
    session: {
      create: {
        after: async (session) => {
          await log("login", `User logged in`, session.userId)
        },
      },
    },
  },
  plugins: [nextCookies()],
})
