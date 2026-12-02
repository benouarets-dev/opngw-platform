"use client"

import * as React from "react"

import { Tabs } from "@/components/ui/tabs"

/**
 * Tabs that keep the open tab in `?tab=` (replaceState, no navigation): links, reloads, the
 * breadcrumb and the sidebar's active sub item all follow the tab.
 */
export function UrlTabs(props: React.ComponentProps<typeof Tabs>) {
  return (
    <Tabs
      {...props}
      onValueChange={(value) => {
        const url = new URL(window.location.href)
        url.searchParams.set("tab", String(value))
        window.history.replaceState(null, "", url)
      }}
    />
  )
}
