import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  ArrowRightLeft,
  Briefcase,
  CalendarDays,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Newspaper,
  Settings,
  Users,
  UsersRound,
} from 'lucide-react'

/** Peta ikon navigasi admin — nama string disimpan di roles.ts (tanpa JSX). */
export const adminIcons = {
  Activity,
  ArrowRightLeft,
  Briefcase,
  CalendarDays,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Newspaper,
  Settings,
  Users,
  UsersRound,
} satisfies Record<string, LucideIcon>

export type LucideIconName = keyof typeof adminIcons
