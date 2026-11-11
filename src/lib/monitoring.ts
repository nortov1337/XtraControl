import { exec } from "./ssh"
import type { MonitoringData, ProcessInfo, ServiceInfo } from "@/types/server"

export async function collectMonitoringData(server: {
  ip: string
  port: number
  username: string
  authType: string
  password?: string | null
  sshKey?: string | null
}): Promise<MonitoringData> {
  const commands = [
    "top -bn1 | grep 'Cpu(s)' | awk '{print $2}' | cut -d'%' -f1",
    "free -b | awk '/^Mem:/{print $2,$3}'",
    "free -b | awk '/^Swap:/{print $2,$3}'",
    "df -B1 / | awk 'NR==2{print $2,$3,$5}'",
    "cat /proc/uptime | awk '{print $1}'",
  ]

  const results = await Promise.all(
    commands.map((cmd) =>
      exec(server, cmd).then((r) => r.stdout.trim()).catch(() => "")
    )
  )

  const [cpuStr, ramStr, swapStr, diskStr, uptimeStr] = results

  const cpu = Number.parseFloat(cpuStr) || 0

  const [ramTotalBytes, ramUsedBytes] = ramStr.split(/\s+/).map(Number)
  const ramTotal = ramTotalBytes || 0
  const ramUsed = ramUsedBytes || 0
  const ram = ramTotal > 0 ? Math.round((ramUsed / ramTotal) * 100) : 0

  const [swapTotalBytes, swapUsedBytes] = swapStr.split(/\s+/).map(Number)
  const swapTotal = swapTotalBytes || 0
  const swapUsed = swapUsedBytes || 0
  const swap = swapTotal > 0 ? Math.round((swapUsed / swapTotal) * 100) : 0

  const [diskTotalBytes, diskUsedBytes, diskPercentRaw] = diskStr.split(/\s+/)
  const diskTotal = Number.parseInt(diskTotalBytes) || 0
  const diskUsed = Number.parseInt(diskUsedBytes) || 0
  const disk = Number.parseInt((diskPercentRaw ?? "").replace("%", "")) || 0

  const uptime = Number.parseFloat(uptimeStr) || 0

  return { cpu, ram, ramUsed, ramTotal, disk, diskUsed, diskTotal, swap, swapUsed, swapTotal, uptime }
}

export async function collectProcesses(server: {
  ip: string
  port: number
  username: string
  authType: string
  password?: string | null
  sshKey?: string | null
}): Promise<ProcessInfo[]> {
  const cmd = "ps aux --sort=-%cpu | head -100"
  const result = await exec(server, cmd)
  if (!result.stdout) return []

  const lines = result.stdout.trim().split("\n")
  const processes: ProcessInfo[] = []

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const parts = line.split(/\s+/)
    if (parts.length < 11) continue

    const user = parts[0]
    const cpu = Number.parseFloat(parts[2]) || 0
    const ram = Number.parseFloat(parts[3]) || 0
    const pid = Number.parseInt(parts[1]) || 0
    const name = parts.slice(10).join(" ")

    processes.push({ pid, name, user, cpu, ram })
  }

  return processes
}

export async function killProcess(
  server: {
    ip: string
    port: number
    username: string
    authType: string
    password?: string | null
    sshKey?: string | null
  },
  pid: number
): Promise<boolean> {
  if (!Number.isInteger(pid) || pid <= 0) {
    throw new Error("Invalid PID")
  }
  const result = await exec(server, `kill ${pid}`)
  return result.code === 0
}

export async function collectServices(server: {
  ip: string
  port: number
  username: string
  authType: string
  password?: string | null
  sshKey?: string | null
}): Promise<ServiceInfo[]> {
  // `systemctl list-units` reports the runtime state (active/sub/...) but not
  // whether the unit is enabled at boot. Enablement lives in `list-unit-files`,
  // so both listings are merged.
  const [unitsResult, unitFilesResult] = await Promise.all([
    exec(
      server,
      "systemctl list-units --type=service --all --no-legend --no-pager 2>/dev/null | head -200"
    ),
    exec(
      server,
      "systemctl list-unit-files --type=service --no-legend --no-pager 2>/dev/null | head -200"
    ),
  ])

  const enabledMap = new Map<string, boolean>()
  for (const line of unitFilesResult.stdout.trim().split("\n")) {
    const parts = line.trim().split(/\s+/)
    if (parts.length < 2) continue
    const [unit, state] = parts
    if (!unit.endsWith(".service")) continue
    enabledMap.set(
      unit.replace(/\.service$/, ""),
      state === "enabled" || state === "enabled-runtime"
    )
  }

  const services = new Map<string, ServiceInfo>()
  for (const line of unitsResult.stdout.trim().split("\n")) {
    const parts = line.trim().split(/\s+/)
    if (parts.length < 4) continue

    const unit = parts[0]
    if (!unit.endsWith(".service")) continue
    const name = unit.replace(/\.service$/, "")
    services.set(name, {
      name,
      status: parts[3],
      enabled: enabledMap.get(name) ?? false,
    })
  }

  for (const [name, enabled] of enabledMap) {
    if (!services.has(name)) services.set(name, { name, status: "inactive", enabled })
  }

  return [...services.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export async function serviceAction(
  server: {
    ip: string
    port: number
    username: string
    authType: string
    password?: string | null
    sshKey?: string | null
  },
  serviceName: string,
  action: "start" | "stop" | "restart"
): Promise<boolean> {
  // The service name comes from the request body; reject anything that is not
  // a plain systemd unit name so it cannot be used for shell injection.
  if (!/^[a-zA-Z0-9@._:-]+$/.test(serviceName)) {
    throw new Error("Invalid service name")
  }
  const unit = serviceName.endsWith(".service") ? serviceName : `${serviceName}.service`
  const result = await exec(server, `systemctl ${action} '${unit}' 2>&1`)
  return result.code === 0
}
