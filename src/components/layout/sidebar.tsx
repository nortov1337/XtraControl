"use client"

import { useState, useEffect } from "react"
import {
  LayoutDashboard,
  Server,
  Settings,
  User,
  ChevronLeft,
  ChevronDown,
  Activity,
  Shield,
  Users,
  FileText,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { authClient } from "@/lib/auth-client"
import { motion, AnimatePresence } from "framer-motion"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const baseNavItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/servers", label: "Servers", icon: Server },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/profile", label: "Profile", icon: User },
]

const adminSubItems = [
  { href: "/administration", label: "Dashboard", icon: LayoutDashboard },
  { href: "/administration/users", label: "Users", icon: Users },
  { href: "/administration/servers", label: "Servers", icon: Server },
  { href: "/administration/logs", label: "Logs", icon: FileText },
]

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname()
  const { data: session } = authClient.useSession()
  const user = session?.user
  const [userRole, setUserRole] = useState("user")
  const [adminOpen, setAdminOpen] = useState(false)

  useEffect(() => {
    if (!user?.id) return
    fetch("/api/user/me")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.role) setUserRole(data.role) })
      .catch(() => {})
  }, [user?.id])

  useEffect(() => {
    if (pathname.startsWith("/administration")) setAdminOpen(true)
  }, [pathname])

  const isAdmin = userRole === "admin"

  const navItems = isAdmin
    ? [...baseNavItems, { href: "#", label: "Admin", icon: Shield, sub: adminSubItems }]
    : baseNavItems

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() ?? "U"

  return (
    <aside
      className={cn(
        "relative flex flex-col border-r bg-sidebar transition-all duration-300",
        collapsed ? "w-16" : "w-60"
      )}
    >
      <div className="flex h-14 items-center border-b px-4">
        <AnimatePresence mode="wait">
          {!collapsed ? (
            <motion.span
              key="logo"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-sm font-semibold tracking-tight"
            >
              XtraControl
            </motion.span>
          ) : (
            <motion.span
              key="logo-small"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mx-auto text-sm font-bold"
            >
              XC
            </motion.span>
          )}
        </AnimatePresence>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className={cn("ml-auto h-7 w-7", collapsed && "ml-0")}
        >
          <ChevronLeft
            className={cn(
              "h-4 w-4 transition-transform",
              collapsed && "rotate-180"
            )}
          />
        </Button>
      </div>

      <nav className="flex-1 space-y-1 p-2">
        {navItems.map((item) => {
          if ("sub" in item && item.sub) {
            const isAdminActive = pathname.startsWith("/administration")
            return (
              <div key={item.label}>
                {collapsed ? (
                  <TooltipProvider delay={0}>
                    <Tooltip>
                      <TooltipTrigger render={
                        <Link href="/administration" className="flex items-center justify-center w-full rounded-lg px-3 py-2 text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors">
                          <item.icon className="h-4 w-4 shrink-0" />
                        </Link>
                      }>
                        <item.icon className="h-4 w-4 shrink-0" />
                      </TooltipTrigger>
                      <TooltipContent side="right">Admin</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                ) : (
                  <>
                    <button
                      onClick={() => setAdminOpen(!adminOpen)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors w-full",
                        isAdminActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1 text-left">{item.label}</span>
                      <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", adminOpen && "rotate-180")} />
                    </button>
                    <AnimatePresence>
                      {adminOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className="overflow-hidden"
                        >
                          <div className="ml-3 border-l pl-2 space-y-0.5 mt-0.5">
                            {item.sub.map((sub: typeof adminSubItems[number]) => {
                              const isSubActive = pathname === sub.href
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  className={cn(
                                    "flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                                    isSubActive
                                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                      : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                                  )}
                                >
                                  <sub.icon className="h-3.5 w-3.5 shrink-0" />
                                  <span>{sub.label}</span>
                                </Link>
                              )
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </div>
            )
          }

          const isActive = pathname === item.href
          const linkClasses = cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            isActive
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
          )
          return (
            <TooltipProvider key={item.href} delay={0}>
              {collapsed ? (
                <Tooltip>
                  <TooltipTrigger
                    render={<Link href={item.href} className={linkClasses} />}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Link href={item.href} className={linkClasses}>
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              )}
            </TooltipProvider>
          )
        })}
      </nav>

      <div className="border-t p-2">
        <div
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2",
            collapsed && "justify-center"
          )}
        >
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user?.name ?? "User"}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
