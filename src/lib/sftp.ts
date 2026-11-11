import { Client, SFTPWrapper, Stats, FileEntryWithStats, type ConnectConfig } from "ssh2"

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
    keepaliveInterval: 0,
    ...(server.authType === "password" && server.password
      ? { password: server.password }
      : server.authType === "ssh-key" && server.sshKey
        ? { privateKey: server.sshKey }
        : {}),
  }
}

export interface FileEntry {
  name: string
  path: string
  type: "file" | "dir" | "link"
  size: number
  mode: string
  modified: Date
}

export async function listFiles(
  server: Parameters<typeof getConfig>[0],
  dirPath: string
): Promise<FileEntry[]> {
  const config = getConfig(server)
  const client = new Client()
  await new Promise<void>((resolve, reject) => {
    client.on("ready", () => resolve())
    client.on("error", reject)
    client.connect(config)
  })

  return new Promise((resolve, reject) => {
    client.sftp((err: Error | undefined, sftp: SFTPWrapper) => {
      if (err) { client.end(); reject(err); return }
      sftp.readdir(dirPath, (err2: Error | undefined, list: FileEntryWithStats[]) => {
        client.end()
        if (err2) { reject(err2); return }
        const entries: FileEntry[] = list.map((item) => ({
          name: item.filename,
          path: dirPath === "/" ? `/${item.filename}` : `${dirPath}/${item.filename}`,
          type: item.attrs.isDirectory() ? "dir" : item.attrs.isSymbolicLink() ? "link" : "file",
          size: item.attrs.size,
          mode: item.attrs.mode.toString(8),
          modified: new Date(item.attrs.mtime * 1000),
        }))
        entries.sort((a, b) => {
          if (a.type !== b.type) return a.type === "dir" ? -1 : 1
          return a.name.localeCompare(b.name)
        })
        resolve(entries)
      })
    })
  })
}

export async function readFile(
  server: Parameters<typeof getConfig>[0],
  filePath: string
): Promise<string> {
  const config = getConfig(server)
  const client = new Client()
  await new Promise<void>((resolve, reject) => {
    client.on("ready", () => resolve())
    client.on("error", reject)
    client.connect(config)
  })

  return new Promise((resolve, reject) => {
    client.sftp((err: Error | undefined, sftp: SFTPWrapper) => {
      if (err) { client.end(); reject(err); return }
      let data = ""
      sftp.createReadStream(filePath)
        .on("data", (chunk: Buffer) => { data += chunk.toString() })
        .on("end", () => { client.end(); resolve(data) })
        .on("error", (err2: Error) => { client.end(); reject(err2) })
    })
  })
}

export async function writeFile(
  server: Parameters<typeof getConfig>[0],
  filePath: string,
  content: string
): Promise<void> {
  return writeFileBuffer(server, filePath, Buffer.from(content, "utf8"))
}

export async function readFileBuffer(
  server: Parameters<typeof getConfig>[0],
  filePath: string
): Promise<Buffer> {
  const config = getConfig(server)
  const client = new Client()
  await new Promise<void>((resolve, reject) => {
    client.on("ready", () => resolve())
    client.on("error", reject)
    client.connect(config)
  })

  return new Promise((resolve, reject) => {
    client.sftp((err: Error | undefined, sftp: SFTPWrapper) => {
      if (err) { client.end(); reject(err); return }
      const chunks: Buffer[] = []
      sftp.createReadStream(filePath)
        .on("data", (chunk: Buffer) => { chunks.push(chunk) })
        .on("end", () => { client.end(); resolve(Buffer.concat(chunks)) })
        .on("error", (err2: Error) => { client.end(); reject(err2) })
    })
  })
}

export async function writeFileBuffer(
  server: Parameters<typeof getConfig>[0],
  filePath: string,
  content: Buffer
): Promise<void> {
  const config = getConfig(server)
  const client = new Client()
  await new Promise<void>((resolve, reject) => {
    client.on("ready", () => resolve())
    client.on("error", reject)
    client.connect(config)
  })

  return new Promise((resolve, reject) => {
    client.sftp((err: Error | undefined, sftp: SFTPWrapper) => {
      if (err) { client.end(); reject(err); return }
      const stream = sftp.createWriteStream(filePath)
      stream.on("close", () => { client.end(); resolve() })
      stream.on("error", (err2: Error) => { client.end(); reject(err2) })
      stream.end(content)
    })
  })
}

export async function deleteFile(
  server: Parameters<typeof getConfig>[0],
  filePath: string
): Promise<void> {
  const config = getConfig(server)
  const client = new Client()
  await new Promise<void>((resolve, reject) => {
    client.on("ready", () => resolve())
    client.on("error", reject)
    client.connect(config)
  })

  return new Promise((resolve, reject) => {
    client.sftp((err: Error | undefined, sftp: SFTPWrapper) => {
      if (err) { client.end(); reject(err); return }
      sftp.stat(filePath, (err2: Error | undefined, stats: Stats) => {
        if (err2) { client.end(); reject(err2); return }
        const cb = (err3: Error | null | undefined) => {
          client.end()
          if (err3) reject(err3)
          else resolve()
        }
        if (stats.isDirectory()) {
          sftp.rmdir(filePath, cb)
        } else {
          sftp.unlink(filePath, cb)
        }
      })
    })
  })
}

export async function renameFile(
  server: Parameters<typeof getConfig>[0],
  oldPath: string,
  newPath: string
): Promise<void> {
  const config = getConfig(server)
  const client = new Client()
  await new Promise<void>((resolve, reject) => {
    client.on("ready", () => resolve())
    client.on("error", reject)
    client.connect(config)
  })

  return new Promise((resolve, reject) => {
    client.sftp((err: Error | undefined, sftp: SFTPWrapper) => {
      if (err) { client.end(); reject(err); return }
      sftp.rename(oldPath, newPath, (err2: Error | null | undefined) => {
        client.end()
        if (err2) reject(err2)
        else resolve()
      })
    })
  })
}

export async function createDir(
  server: Parameters<typeof getConfig>[0],
  dirPath: string
): Promise<void> {
  const config = getConfig(server)
  const client = new Client()
  await new Promise<void>((resolve, reject) => {
    client.on("ready", () => resolve())
    client.on("error", reject)
    client.connect(config)
  })

  return new Promise((resolve, reject) => {
    client.sftp((err: Error | undefined, sftp: SFTPWrapper) => {
      if (err) { client.end(); reject(err); return }
      sftp.mkdir(dirPath, (err2: Error | null | undefined) => {
        client.end()
        if (err2) reject(err2)
        else resolve()
      })
    })
  })
}

export async function createFile(
  server: Parameters<typeof getConfig>[0],
  filePath: string
): Promise<void> {
  return writeFile(server, filePath, "")
}

export async function copyFile(
  server: Parameters<typeof getConfig>[0],
  srcPath: string,
  destPath: string
): Promise<void> {
  const content = await readFileBuffer(server, srcPath)
  await writeFileBuffer(server, destPath, content)
}

export async function moveFile(
  server: Parameters<typeof getConfig>[0],
  srcPath: string,
  destPath: string
): Promise<void> {
  await renameFile(server, srcPath, destPath)
}
