import type { CSSProperties, ReactNode } from "react"

import { cn } from "@/lib/utils"

/**
 * Dropdown panel that unrolls downwards from its button and rolls back up on
 * close (clip + slight drop + fade), instead of popping in and out. It stays
 * mounted so it can animate out; while closed it is hidden from clicks,
 * keyboard and screen readers.
 */
export function AnimatedDropdown({
  open,
  className,
  style,
  role = "menu",
  ariaLabel,
  children,
}: {
  open: boolean
  className?: string
  style?: CSSProperties
  role?: string
  ariaLabel?: string
  children: ReactNode
}) {
  return (
    <div
      role={role}
      aria-label={ariaLabel}
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "absolute z-50 transition-[opacity,translate,clip-path,visibility] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
        // Negative side/bottom insets leave room for the drop shadow.
        open
          ? "visible translate-y-0 opacity-100 [clip-path:inset(0_-48px_-48px_-48px)]"
          : "pointer-events-none invisible -translate-y-1.5 opacity-0 [clip-path:inset(0_-48px_100%_-48px)] duration-300",
        className,
      )}
      style={style}
    >
      {children}
    </div>
  )
}

/** Fade-and-rise delay for the n-th item inside an opening dropdown. */
export function dropdownItemStyle(open: boolean, index: number): CSSProperties {
  return { transitionDelay: open ? `${80 + index * 30}ms` : "0ms" }
}

export const dropdownItemClass = (open: boolean) =>
  cn(
    "transition-[opacity,translate] duration-300 ease-out",
    open ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
  )
