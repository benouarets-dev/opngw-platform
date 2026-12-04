"use client"

import { BookOpenIcon, SettingsIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

import { setLocale, signOut } from "@/app/actions"
import { PlatformBrand } from "@/components/app/platform-brand"
import {
  type AppNavItem,
  AppSidebar,
  activeLink,
} from "@/components/opngw/app-sidebar"
import { HelpButtons } from "@/components/opngw/help-buttons"
import {
  SearchCommand,
  type SearchItem,
} from "@/components/opngw/search-command"
import { ShortcutsDialog } from "@/components/opngw/shortcuts-dialog"
import { TopBar } from "@/components/opngw/top-bar"
import { UserMenu } from "@/components/opngw/user-menu"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { useI18n } from "@/lib/i18n/client"
import { platformNav } from "@/lib/nav"
import type { Me } from "@/lib/types"

/** The guides of opngw. */
export const DOCS_URL =
  "https://github.com/benouarets-dev/opngw/tree/main/docs/guides"

const LANGUAGES = [
  { value: "en", label: "English", flag: "🇬🇧" },
  { value: "de", label: "Deutsch", flag: "🇩🇪" },
]

/**
 * The frame of the platform console from the @opngw/ui shell items: the sidebar with the platform
 * in the switcher's place and the person at the bottom, the top bar with the page's name, "Create
 * new" (platform admins), the help buttons, ⌘K search and the "?" shortcuts list. App glue only: navigation, texts and
 * actions of this app go in as props.
 */
export function PlatformShell({
  me,
  children,
}: {
  me: Me
  children: React.ReactNode
}) {
  const { t, locale } = useI18n()
  const pathname = usePathname()
  const router = useRouter()
  const admin = me.user.platform_admin
  const nav: AppNavItem[][] = platformNav(admin).map((group) =>
    group.map((item) => ({
      ...item,
      label: t(item.label),
      exact: item.href === "/",
      children: item.children?.map((link) => ({
        ...link,
        label: t(link.label),
      })),
    }))
  )
  const active = activeLink(nav, pathname)
  const search: SearchItem[] = nav.flat().flatMap((item) =>
    (item.children ?? [item]).map((link) => ({
      title: item.children ? `${item.label} › ${link.label}` : link.label,
      href: link.href,
      section: t("console.platform"),
    }))
  )
  const create = admin
    ? [
        { label: t("orgs.new"), href: "/" },
        { label: t("nodes.new"), href: "/nodes?tab=nodes" },
        { label: t("setupKeys.new"), href: "/nodes?tab=setup-keys" },
        { label: t("providers.create"), href: "/providers/new" },
        { label: t("secrets.create"), href: "/secrets" },
      ]
    : []
  const language = async (value: string) => {
    const form = new FormData()
    form.set("locale", value)
    await setLocale(form)
    router.refresh()
  }
  return (
    <SidebarProvider>
      <AppSidebar
        groups={nav}
        pathname={pathname}
        linkAs={Link}
        header={<PlatformBrand label={t("console.platformShort")} />}
        footer={
          <UserMenu
            user={{ name: me.user.display_name, email: me.user.email }}
            links={[
              {
                label: t("nav.account"),
                href: "/settings",
                icon: SettingsIcon,
              },
              {
                label: t("nav.docs"),
                href: DOCS_URL,
                icon: BookOpenIcon,
                external: true,
              },
            ]}
            languages={LANGUAGES}
            locale={locale}
            onLocaleChange={language}
            onSignOut={signOut}
            linkAs={Link}
            labels={{
              theme: t("nav.themeLabel"),
              system: t("settings.themeSystem"),
              light: t("settings.themeLight"),
              dark: t("settings.themeDark"),
              language: t("nav.language"),
              signOut: t("nav.signOut"),
            }}
          />
        }
      />
      <SidebarInset className="min-w-0">
        <TopBar
          title={active?.link.label}
          create={create}
          createLabel={t("nav.createNew")}
          linkAs={Link}
        >
          <HelpButtons
            docsUrl={DOCS_URL}
            docsLabel={t("nav.docs")}
            agentLabel={t("nav.agent")}
            agentHint={t("nav.agentSoon")}
          />
          <SearchCommand
            items={search}
            onNavigate={router.push}
            placeholder={t("search.placeholder")}
            empty={t("search.empty")}
          />
          <ShortcutsDialog
            labels={{
              title: t("shortcuts.title"),
              hint: t("shortcuts.hint"),
              search: t("shortcuts.search"),
              listSearch: t("shortcuts.listSearch"),
              theme: t("shortcuts.theme"),
              help: t("shortcuts.help"),
              close: t("shortcuts.close"),
            }}
          />
        </TopBar>
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
