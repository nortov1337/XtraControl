"use client"

import { Moon, Sun } from "lucide-react"
import { motion } from "framer-motion"
import { useTheme } from "./theme-provider"
import { cn } from "@/lib/utils"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className={cn(
        "relative inline-flex h-9 w-16 items-center rounded-full transition-colors",
        "bg-zinc-200 dark:bg-zinc-700"
      )}
    >
      <motion.div
        className={cn(
          "absolute flex h-7 w-7 items-center justify-center rounded-full",
          "bg-white shadow-sm dark:bg-zinc-900"
        )}
        animate={{ x: theme === "dark" ? 32 : 4 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      >
        {theme === "dark" ? (
          <Moon className="h-3.5 w-3.5 text-zinc-400" />
        ) : (
          <Sun className="h-3.5 w-3.5 text-amber-500" />
        )}
      </motion.div>
    </button>
  )
}
