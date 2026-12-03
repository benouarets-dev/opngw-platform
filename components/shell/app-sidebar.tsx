"use client"

import { ChevronRightIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Mark } from "@/components/brand"
import {
  SearchCommand,
  type SearchItem,
} from "@/components/shell/search-command"
import { UserMenu } from "@/components/shell/user-menu"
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
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import { useI18n } from "@/lib/i18n/client"
import { activeLink, platformNav } from "@/lib/nav"
import type { Me } from "@/lib/types"

/**
 * The platform console's sidebar (Vercel / Supabase 2026): the installation on top, "Find", one
 * fixed list of entries in groups — entries with pages fold them in and out — and the person at the
 * bottom.
 */
export function AppSidebar({ me }: { me: Me }) {
  const { t } = useI18n()
  const pathname = usePathname()
  const groups = platformNav(me.user.platform_admin)
  const active = activeLink(groups, pathname)
  const search: SearchItem[] = groups.flat().flatMap((item) =>
    (item.children ?? [item]).map((link) => ({
      title: item.children
        ? `${t(item.label)} › ${t(link.label)}`
        : t(link.label),
      href: link.href,
      section: t("console.platform"),
    }))
  )

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="group-data-[collapsible=icon]:justify-center"
              tooltip={t("console.platform")}
              render={<Link href="/" />}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background">
                <Mark />
              </span>
              <span className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-medium">opngw</span>
                <span className="truncate text-xs text-muted-foreground">
                  {t("console.platformShort")}
                </span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
            <SearchCommand items={search} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group, index) => (
          <div key={index} className="contents">
            {index > 0 && <SidebarSeparator className="mx-0" />}
            <SidebarGroup>
              <SidebarMenu>
                {group.map((item) =>
                  item.children ? (
                    <Collapsible
                      key={item.href}
                      defaultOpen={active?.item === item}
                      className="group/collapsible"
                      render={<SidebarMenuItem />}
                    >
                      <CollapsibleTrigger
                        render={
                          <SidebarMenuButton
                            tooltip={t(item.label)}
                            isActive={active?.item === item}
                          />
                        }
                      >
                        <item.icon />
                        <span>{t(item.label)}</span>
                        <ChevronRightIcon className="ml-auto text-muted-foreground transition-transform duration-200 group-data-open/collapsible:rotate-90" />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {item.children.map((child) => (
                            <SidebarMenuSubItem key={child.href}>
                              <SidebarMenuSubButton
                                isActive={active?.link === child}
                                render={<Link href={child.href} />}
                              >
                                <span>{t(child.label)}</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </Collapsible>
                  ) : (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={active?.item === item}
                        tooltip={t(item.label)}
                        render={<Link href={item.href} />}
                      >
                        <item.icon />
                        <span>{t(item.label)}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                )}
              </SidebarMenu>
            </SidebarGroup>
          </div>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <UserMenu user={me.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
