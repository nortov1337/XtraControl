import { Client, type ClientChannel, type ConnectConfig } from "ssh2"

interface TerminalSession {
  client: Client
  stream: ClientChannel | null
  createdAt: Date
  userId: string
  serverId: string
}

const sessions = new Map<string, TerminalSession>()

function generateId(): string {
  return (
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
  )
}

function getConfig(server: {
  ip: string
  port: number
  username: string
  authType: string
  password?: string | null
  sshKey?: string | null
}): ConnectConfig {
  return {
    host: server.ip,
    port: server.port,
    username: server.username,
    readyTimeout: 10000,
    keepaliveInterval: 10000,
    keepaliveCountMax: 3,
    ...(server.authType === "password" && server.password
      ? { password: server.password }
      : {}),
    ...(server.authType === "ssh-key" && server.sshKey
      ? { privateKey: server.sshKey }
      : {}),
  }
}

export async function createSession(
  server: {
    ip: string
    port: number
    username: string
    authType: string
    password?: string | null
    sshKey?: string | null
  },
  owner: { userId: string; serverId: string },
  cols = 80,
  rows = 24
): Promise<string> {
  return new Promise((resolve, reject) => {
    const client = new Client()
    const id = generateId()
    const session: TerminalSession = {
      client,
      stream: null,
      createdAt: new Date(),
      userId: owner.userId,
      serverId: owner.serverId,
    }

    client.on("ready", () => {
      client.shell({ term: "xterm-256color", cols, rows }, (err, stream) => {
        if (err) {
          client.end()
          reject(err)
          return
        }
        session.stream = stream
        sessions.set(id, session)
        stream.on("close", () => {
          sessions.delete(id)
          client.end()
        })
        resolve(id)
      })
    })

    client.on("error", (err) => {
      sessions.delete(id)
      reject(err)
    })

    client.connect(getConfig(server))
  })
}

export function writeInput(sessionId: string, input: string): void {
  const session = sessions.get(sessionId)
  if (!session || !session.stream) throw new Error("Session not found")
  session.stream.write(input)
}

export function resizeSession(
  sessionId: string,
  cols: number,
  rows: number
): void {
  const session = sessions.get(sessionId)
  if (!session || !session.stream) throw new Error("Session not found")
  session.stream.setWindow(rows, cols, 0, 0)
}

export function getSession(sessionId: string): TerminalSession | undefined {
  return sessions.get(sessionId)
}

/**
 * Returns a session only if it belongs to the given user and server.
 * Terminal sessions are kept in-memory per process; without this check any
 * authenticated user could attach to someone else's shell by guessing an id.
 */
export function getOwnedSession(
  sessionId: string,
  userId: string,
  serverId: string
): TerminalSession | undefined {
  const session = sessions.get(sessionId)
  if (!session) return undefined
  if (session.userId !== userId || session.serverId !== serverId) return undefined
  return session
}

export function closeSession(sessionId: string): void {
  const session = sessions.get(sessionId)
  if (!session) return
  if (session.stream) session.stream.close()
  session.client.end()
  sessions.delete(sessionId)
}
