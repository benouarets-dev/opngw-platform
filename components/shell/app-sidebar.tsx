"use client"

import { ChevronRightIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"

import { Mark } from "@/components/brand"
import { NavUser } from "@/components/shell/nav-user"
import {
  SearchCommand,
  type SearchItem,
} from "@/components/shell/search-command"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { useI18n } from "@/lib/i18n/client"
import { isActive, platformNav } from "@/lib/nav"
import type { Me } from "@/lib/types"

/** The platform console's sidebar (shadcn sidebar-07): brand, search, navigation, account. */
export function AppSidebar({ me }: { me: Me }) {
  const { t } = useI18n()
  const pathname = usePathname()
  const tab = useSearchParams().get("tab")
  const sections = platformNav(me.user.platform_admin)
  const search: SearchItem[] = sections.flatMap((section) =>
    section.items.flatMap((item) =>
      (item.children ?? [item]).map((link) => ({
        title: item.children
          ? `${t(item.label)} › ${t(link.label)}`
          : t(link.label),
        href: link.href,
        section: section.label ? t(section.label) : "opngw",
      }))
    )
  )

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip={t("console.platform")}
              render={<Link href="/" />}
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg border bg-background">
                <Mark />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">opngw</span>
                <span className="truncate text-xs text-muted-foreground">
                  {t("console.platform")}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SearchCommand items={search} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {sections.map((section, index) => (
          <SidebarGroup key={section.label ?? index}>
            {section.label && (
              <SidebarGroupLabel>{t(section.label)}</SidebarGroupLabel>
            )}
            <SidebarMenu>
              {section.items.map((item) => {
                if (!item.children) {
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isActive(item.href, pathname, tab)}
                        tooltip={t(item.label)}
                        render={<Link href={item.href} />}
                      >
                        <item.icon />
                        <span>{t(item.label)}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                }
                return (
                  <Collapsible
                    key={item.href}
                    defaultOpen={isActive(item.href, pathname, null)}
                    className="group/collapsible"
                    render={<SidebarMenuItem />}
                  >
                    <CollapsibleTrigger
                      render={<SidebarMenuButton tooltip={t(item.label)} />}
                    >
                      <item.icon />
                      <span>{t(item.label)}</span>
                      <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90" />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.children.map((child) => (
                          <SidebarMenuSubItem key={child.href}>
                            <SidebarMenuSubButton
                              isActive={isActive(
                                child.href,
                                pathname,
                                tab,
                                item.children
                              )}
                              render={<Link href={child.href} />}
                            >
                              <span>{t(child.label)}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </Collapsible>
                )
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={me.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
