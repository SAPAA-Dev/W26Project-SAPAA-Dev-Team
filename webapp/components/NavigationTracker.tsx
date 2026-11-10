'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { rememberNavigationPath } from '@/lib/navigationStack'

let isClientNavigation = false

export default function NavigationTracker() {
  const pathname = usePathname()

  useEffect(() => {
    rememberNavigationPath(pathname, !isClientNavigation)
    isClientNavigation = true
  }, [pathname])

  return null
}
