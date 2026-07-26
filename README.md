# XtraControl

**XtraControl** — Web-based VPS management panel.  
Manage unlimited servers via SSH from a single interface: terminal, file manager, monitoring, and administration.

---

## Features

- Server management (password/SSH key auth, batch ops, context menu)
- Web Console — xterm.js terminal with SSE real-time output
- SFTP File Manager — browse, edit, upload, download, rename, delete
- Monitoring — CPU, RAM, Disk, Swap with live charts (5s polling)
- Process management — list and kill processes
- Systemd services — list, start, stop, restart
- System info — OS, kernel, CPU, RAM, disk, uptime
- Command history with exit code, duration, user
- Dashboard with stats, quick actions, activity feed
- Admin panel — users, servers, logs, panel settings
- Dark/light theme, responsive, role-based access

---

## Stack

**Framework:** Next.js 16 + React 19 + TypeScript 5  
**Styling:** Tailwind CSS 4 + shadcn/ui (base-nova) + Framer Motion 12  
**Database:** PostgreSQL + Prisma 7  
**Auth:** Better-Auth 1.6 (email/password)  
**SSH:** ssh2 + @xterm/xterm 6  
**Charts:** Recharts 3 &nbsp;|&nbsp; **Tables:** @tanstack/react-table 8  
**Validation:** Zod 4 &nbsp;|&nbsp; **Notifications:** Sonner 2

---

## Quick Start

Requirements: Node.js 20+, PostgreSQL 14+

```bash
git clone https://github.com/your-username/xtracontrol.git
cd xtracontrol
npm install
```

```bash
createdb xtracontrol
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
prisma/                # Schema + migrations
src/
├── app/(auth)/        # Login, register
├── app/(dashboard)/   # Dashboard, servers, profile, admin
├── app/api/           # All API routes
├── components/ui/     # shadcn/ui primitives
├── components/auth/   # Auth forms
├── components/layout/ # Sidebar, Topbar
├── components/servers/# Tables, terminal, monitoring, files
├── lib/               # SSH, SFTP, auth, monitoring logic
└── types/             # TypeScript interfaces
```

---

## Usage

1. **Register** at `/register`, then log in
2. **Add a server** — name, IP, port, username, password or SSH key
3. **Manage** — open server detail to use terminal, monitoring, file manager, processes, services
4. **Batch** — select multiple servers to run commands, check status, reboot, or shutdown
5. **Admin** — users role `admin` get access to `/administration` panel

---

## Security

- Passwords hashed with bcryptjs, HTTP-only session cookies with CSRF protection
- Role-based access on all API routes (`requireAuth()` / `requireAdmin()`)
- Direct SSH connections from server — no third-party proxies

---

## Roadmap

Docker management, WebSocket real-time monitoring, push notifications (Telegram/Email), public REST API, server groups, cron scheduler, backups, 2FA, i18n.

---ы