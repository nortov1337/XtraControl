export interface Server {
  id: string
  name: string
  description: string | null
  ip: string
  port: number
  username: string
  authType: string
  location: string | null
  status: string
  createdAt: string
  updatedAt: string
}

export interface ServerFull extends Server {
  /** Secrets are never sent to the browser; these flags only describe them. */
  password?: string | null
  sshKey?: string | null
  hasPassword?: boolean
  hasSshKey?: boolean
  systemInfo: SystemInfo | null
  lastInfoUpdate: string | null
  lastSeen: string | null
}

export interface SystemInfo {
  hostname: string
  os: string
  osVersion: string
  kernel: string
  arch: string
  uptime: number
  cpu: string
  cpuCores: number
  cpuUsage: number
  ramTotal: number
  ramUsed: number
  ramPercent: number
  swapTotal: number
  swapUsed: number
  swapPercent: number
  diskTotal: number
  diskUsed: number
  diskPercent: number
  [key: string]: unknown
}

export interface ActivityLog {
  id: string
  action: string
  details: string | null
  serverId: string | null
  createdAt: string
}

export interface DashboardStats {
  totalServers: number
  onlineCount: number
  offlineCount: number
  avgCpu: number
  avgRam: number
  lastCommand: string | null
  lastSeen: string | null
}

export interface MonitoringData {
  cpu: number
  ram: number
  ramUsed: number
  ramTotal: number
  disk: number
  diskUsed: number
  diskTotal: number
  swap: number
  swapUsed: number
  swapTotal: number
  uptime: number
}

export interface ProcessInfo {
  pid: number
  name: string
  user: string
  cpu: number
  ram: number
}

export interface ServiceInfo {
  name: string
  status: string
  enabled: boolean
}

export interface CommandHistoryEntry {
  id: string
  command: string
  serverId: string
  serverName?: string
  username: string
  exitCode: number | null
  duration: number | null
  success: boolean
  createdAt: string
}
