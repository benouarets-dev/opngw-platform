"use client"

import {
  ChevronsUpDownIcon,
  LogOutIcon,
  MoonIcon,
  SettingsIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"

import { setLocale, signOut, signOutEverywhere } from "@/app/actions"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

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
} from "@/components/ui/sidebar"
import { OpngwIcon, OpngwLogo } from "@/components/brand-mark"
import { CommandSearch, type SearchItem } from "@/components/command-search"
import { UserAvatar } from "@/components/user-avatar"
import { useI18n } from "@/lib/i18n/client"
import { isActive, NAV } from "@/lib/nav"
import type { Me } from "@/lib/types"

/** Platform administration navigation, grouped like the tenant console. */
export function AppSidebar({ me }: { me: Me }) {
  const { t, locale } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const router = useRouter()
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
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
                <UserAvatar name={me.user.display_name} email={me.user.email} />
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">
                    {me.user.display_name}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {me.user.email}
                  </span>
                </div>
                <ChevronsUpDownIcon className="ml-auto size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="min-w-60" align="end" side="top">
                <div className="flex items-center gap-2.5 px-2 py-1.5 text-left text-sm">
                  <UserAvatar
                    name={me.user.display_name}
                    email={me.user.email}
                  />
                  <div className="grid min-w-0 leading-tight">
                    <span className="truncate font-medium">
                      {me.user.display_name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {me.user.email}
                    </span>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem render={<Link href="/settings" />}>
                    <SettingsIcon />
                    {t("nav.settings")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      setTheme(resolvedTheme === "dark" ? "light" : "dark")
                    }
                  >
                    <MoonIcon />
                    {t("nav.theme")}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{t("nav.language")}</DropdownMenuLabel>
                  {(["de", "en"] as const).map((language) => (
                    <DropdownMenuItem
                      key={language}
                      disabled={language === locale}
                      onClick={() => {
                        const data = new FormData()
                        data.set("locale", language)
                        void setLocale(data).then(() => router.refresh())
                      }}
                    >
                      {language === "de" ? "Deutsch" : "English"}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void signOut()}>
                  <LogOutIcon />
                  {t("nav.signOut")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void signOutEverywhere()}>
                  <LogOutIcon />
                  {t("nav.signOutEverywhere")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
