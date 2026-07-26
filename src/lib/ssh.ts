import { Client, type ConnectConfig } from "ssh2"

export interface SSHExecResult {
  stdout: string
  stderr: string
  code: number | null
}

function getConfig(server: {
  ip: string
  port: number
  username: string
  authType: string
  password?: string | null
  sshKey?: string | null
}): ConnectConfig {
  const config: ConnectConfig = {
    host: server.ip,
    port: server.port,
    username: server.username,
    readyTimeout: 10000,
    keepaliveInterval: 0,
  }

  if (server.authType === "password" && server.password) {
    config.password = server.password
  } else if (server.authType === "ssh-key" && server.sshKey) {
    config.privateKey = server.sshKey
  }

  return config
}

function connect(config: ConnectConfig): Promise<Client> {
  return new Promise((resolve, reject) => {
    const client = new Client()
    client.on("ready", () => resolve(client))
    client.on("error", (err) => reject(err))
    client.connect(config)
  })
}

function execCommand(client: Client, command: string): Promise<SSHExecResult> {
  return new Promise((resolve, reject) => {
    let stdout = ""
    let stderr = ""
    let code: number | null = null

    client.exec(command, (err, stream) => {
      if (err) {
        reject(err)
        return
      }

      stream.on("close", (exitCode: number) => {
        code = exitCode
      })

      stream.on("data", (data: Buffer) => {
        stdout += data.toString()
      })

      stream.stderr.on("data", (data: Buffer) => {
        stderr += data.toString()
      })

      stream.on("exit", (exitCode: number) => {
        code = exitCode
      })

      stream.on("end", () => {
        resolve({ stdout, stderr, code })
      })
    })
  })
}

export async function testConnection(server: {
  ip: string
  port: number
  username: string
  authType: string
  password?: string | null
  sshKey?: string | null
}): Promise<boolean> {
  let client: Client | null = null
  try {
    const config = getConfig(server)
    client = await connect(config)
    return true
  } catch {
    return false
  } finally {
    if (client) {
      client.end()
    }
  }
}

export async function exec(server: {
  ip: string
  port: number
  username: string
  authType: string
  password?: string | null
  sshKey?: string | null
}, command: string): Promise<SSHExecResult> {
  let client: Client | null = null
  try {
    const config = getConfig(server)
    client = await connect(config)
    return await execCommand(client, command)
  } finally {
    if (client) {
      client.end()
    }
  }
}
