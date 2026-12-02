import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { GitBranchIcon } from "lucide-react"

import { ActionForm } from "@/components/action-form"
import { PageHeader } from "@/components/page-header"
import { SettingsCard, SettingsRow } from "@/components/settings-list"
import { buttonVariants } from "@/components/ui/button"
import { control, load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { getMe } from "@/lib/session"

import { deleteGitHubApp, finishGitHubApp } from "./actions"

export const metadata: Metadata = { title: "GitHub" }

interface GitHubApp {
  configured: boolean
  app_id: number | null
  slug: string | null
  html_url: string | null
  created_at: string | null
}

/**
 * The installation's GitHub App (ADR-0059): created on GitHub from opngw's manifest, so tenants
 * can connect accounts, pick repositories and deploy on push.
 */
export default async function GitHubPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>
}) {
  const me = await getMe()
  if (!me.user.platform_admin) notFound()
  const [query, t, locale, app] = await Promise.all([
    searchParams,
    getT(),
    getLocale(),
    load<GitHubApp>("/platform/github"),
  ])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const form =
    !app.configured && !query.code
      ? await control<{ url: string; manifest: string }>(
          "/platform/github/manifest",
          { method: "POST" }
        )
      : null
  return (
    <>
      <PageHeader
        icon={GitBranchIcon}
        title={t("github.title")}
        description={t("github.hint")}
      />
      {app.configured ? (
        <SettingsCard>
          <SettingsRow label={t("github.app")} description={app.slug ?? ""}>
            {app.html_url && (
              <a
                href={app.html_url}
                className={buttonVariants({ variant: "outline" })}
              >
                {t("github.open")}
              </a>
            )}
          </SettingsRow>
          <SettingsRow
            label={t("github.created")}
            description={
              app.created_at ? date.format(new Date(app.created_at)) : ""
            }
          >
            <ActionForm
              action={deleteGitHubApp}
              submit={t("github.disconnect")}
              confirm={t("github.disconnectConfirm")}
              variant="outline"
            />
          </SettingsRow>
        </SettingsCard>
      ) : query.code ? (
        <SettingsCard>
          <SettingsRow
            label={t("github.finish")}
            description={t("github.finishHint")}
          >
            <ActionForm
              action={finishGitHubApp.bind(null, query.code)}
              submit={t("github.finishButton")}
            />
          </SettingsRow>
        </SettingsCard>
      ) : (
        form && (
          <SettingsCard>
            <SettingsRow
              label={t("github.create")}
              description={t("github.createHint")}
            >
              {/* GitHub's manifest flow: a plain form post to github.com. */}
              <form method="post" action={form.url}>
                <input type="hidden" name="manifest" value={form.manifest} />
                <button type="submit" className={buttonVariants()}>
                  {t("github.createButton")}
                </button>
              </form>
            </SettingsRow>
          </SettingsCard>
        )
      )}
    </>
  )
}
