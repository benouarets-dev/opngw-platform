import Link from "next/link"

import { Mark } from "@/components/brand"
import { Button } from "@/components/ui/button"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

/**
 * The platform in the place of the console's organization switcher: the mark, "opngw" and the
 * area below it, in the switcher's dimensions. In the sidebar header (default) or, `plain`, in the
 * header of a create page. It links to the start page; there is nothing to switch between.
 */
export function PlatformBrand({
  label,
  href = "/",
  plain,
}: {
  /** The second line, e.g. "Platform". */
  label: string
  href?: string
  plain?: boolean
}) {
  const content = (
    <>
      <span className="flex size-5 shrink-0 items-center justify-center">
        <Mark className="h-auto w-5" />
      </span>
      <span className="grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
        <span className="truncate font-medium">opngw</span>
        <span className="truncate text-xs text-muted-foreground">{label}</span>
      </span>
    </>
  )
  if (plain)
    return (
      <Button
        variant="ghost"
        nativeButton={false}
        className="h-auto w-60 justify-start gap-2.5 px-2 py-1.5"
        render={<Link href={href} />}
      >
        {content}
      </Button>
    )
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          tooltip={label}
          className="group-data-[collapsible=icon]:justify-center"
          render={<Link href={href} />}
        >
          {content}
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
