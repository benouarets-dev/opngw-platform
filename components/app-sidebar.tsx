"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { OpngwIcon, OpngwLogo } from "@/components/brand-mark"
import { CommandSearch, type SearchItem } from "@/components/command-search"
import { useI18n } from "@/lib/i18n/client"
import { isActive, NAV } from "@/lib/nav"

/** Platform administration navigation, grouped like the tenant console. */
export function AppSidebar() {
  const { t } = useI18n()
  const pathname = usePathname()
  const searchItems: SearchItem[] = NAV.flatMap((section) =>
    section.items.map((item) => ({
      title: t(item.label),
      href: item.href,
      section: section.label ? t(section.label) : "opngw",
    }))
  )

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" />}>
              <OpngwIcon
                size="sm"
                className="hidden group-data-[collapsible=icon]:inline-block"
              />
              <div className="flex flex-1 flex-col items-start gap-0.5 group-data-[collapsible=icon]:hidden">
                <OpngwLogo size="sm" className="h-[18px] w-[101px]" />
                <span className="truncate text-[11px] font-medium tracking-wide text-muted-foreground">
                  {t("console.platform")}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <CommandSearch items={searchItems} />
      </SidebarHeader>
      <SidebarContent>
        {NAV.map((section, index) => (
          <SidebarGroup key={section.label ?? index}>
            {section.label && (
              <SidebarGroupLabel>{t(section.label)}</SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive(item.href, pathname)}
                      tooltip={t(item.label)}
                      render={<Link href={item.href} />}
                    >
                      <item.icon />
                      <span>{t(item.label)}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t">
        <SidebarTrigger aria-label={t("nav.toggleSidebar")} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
