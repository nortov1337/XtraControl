import { exec } from "./ssh"
import type { SystemInfo } from "@/types/server"

function parseLine(value: string): string {
  return value.split(":").slice(1).join(":").trim()
}

function parseFirstLine(output: string): string {
  return output.trim().split("\n")[0]?.trim() ?? ""
}

export async function collectSystemInfo(server: {
  ip: string
  port: number
  username: string
  authType: string
  password?: string | null
  sshKey?: string | null
}): Promise<SystemInfo> {
  const commands = [
    "cat /etc/hostname 2>/dev/null || hostname 2>/dev/null || echo 'unknown'",
    "cat /etc/os-release 2>/dev/null | head -5",
    "uname -r",
    "uname -m",
    "cat /proc/uptime | awk '{print $1}'",
    "cat /proc/cpuinfo | grep 'model name' | head -1",
    "nproc",
    "top -bn1 | grep 'Cpu(s)' | awk '{print $2}'",
    "free -b | awk '/^Mem:/{print $2,$3}'",
    "free -b | awk '/^Swap:/{print $2,$3}'",
    "df -B1 / | awk 'NR==2{print $2,$3,$5}'",
    "cat /proc/cpuinfo | grep 'model name' | head -1",
  ]

  const results = await Promise.all(
    commands.map((cmd) =>
      exec(server, cmd).then((r) => r.stdout).catch(() => "")
    )
  )

  const [
    hostname,
    osRelease,
    kernel,
    arch,
    uptimeStr,
    cpuInfo,
    cpuCoresStr,
    cpuUsageStr,
    ramStr,
    swapStr,
    diskStr,
  ] = results

  const os = extractOsName(osRelease)
  const osVersion = extractOsVersion(osRelease)

  const uptime = Number.parseFloat(uptimeStr) || 0
  const cpuCores = Number.parseInt(cpuCoresStr) || 1
  const cpuUsage = Number.parseFloat(cpuUsageStr) || 0

  const [ramTotalBytes, ramUsedBytes] = ramStr.split(/\s+/).map(Number)
  const [swapTotalBytes, swapUsedBytes] = swapStr.split(/\s+/).map(Number)
  const [diskTotalBytes, diskUsedBytes, diskPercentRaw] = diskStr.split(/\s+/)

  const ramTotal = ramTotalBytes || 0
  const ramUsed = ramUsedBytes || 0
  const swapTotal = swapTotalBytes || 0
  const swapUsed = swapUsedBytes || 0
  const diskTotal = Number.parseInt(diskTotalBytes) || 0
  const diskUsed = Number.parseInt(diskUsedBytes) || 0
  const diskPercent = Number.parseInt((diskPercentRaw ?? "").replace("%", "")) || 0

  return {
    hostname: hostname.trim() || "unknown",
    os,
    osVersion,
    kernel: kernel.trim() || "unknown",
    arch: arch.trim() || "unknown",
    uptime,
    cpu: (cpuInfo ? parseLine(cpuInfo) : "unknown").trim(),
    cpuCores,
    cpuUsage,
    ramTotal,
    ramUsed,
    ramPercent: ramTotal > 0 ? Math.round((ramUsed / ramTotal) * 100) : 0,
    swapTotal,
    swapUsed,
    swapPercent: swapTotal > 0 ? Math.round((swapUsed / swapTotal) * 100) : 0,
    diskTotal,
    diskUsed,
    diskPercent,
  }
}

function extractOsName(osRelease: string): string {
  const match = osRelease.match(/^ID=(.+)$/m)
  if (match) return match[1].replace(/["']/g, "")
  const nameMatch = osRelease.match(/^NAME=(.+)$/m)
  if (nameMatch) return nameMatch[1].replace(/["']/g, "")
  const debian = osRelease.match(/^ID_LIKE=(.+)$/m)
  if (debian) return debian[1].replace(/["']/g, "")
  return "linux"
}

function extractOsVersion(osRelease: string): string {
  const match = osRelease.match(/^VERSION_ID=(.+)$/m)
  if (match) return match[1].replace(/["']/g, "")
  const prettyMatch = osRelease.match(/^VERSION=(.+)$/m)
  if (prettyMatch) return prettyMatch[1].replace(/["']/g, "")
  return ""
}
