import { ExternalLinkIcon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/app/action-form"
import { DetailList } from "@/components/opngw/detail-list"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge } from "@/components/opngw/status-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { deleteGitHubApp, finishGitHubApp } from "./actions"
import { CreateAppButton } from "./create-app-button"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("github.title") }
}

interface GitHubApp {
  configured: boolean
  app_id: number | null
  slug: string | null
  html_url: string | null
  created_at: string | null
}

/**
 * The installation's GitHub App (ADR-0059, ADR-0084): created on GitHub from opngw's manifest under
 * a GitHub organization, so organizations and people connect their accounts and deploy on push. GitHub returns to /github/created, which forwards here
 * with `?code`.
 */
export default async function GitHubPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>
}) {
  await requirePlatformAdmin()
  const [t, locale, { code }, app] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    load<GitHubApp>("/platform/github"),
  ])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })

  return (
    <>
      <PageHeader
        title={t("github.title")}
        description={t("github.hint")}
        badge={
          app.configured ? (
            <StatusBadge tone="success">{t("github.connected")}</StatusBadge>
          ) : (
            <StatusBadge tone="neutral">{t("github.notConnected")}</StatusBadge>
          )
        }
      />
      {app.configured ? (
        <>
          <DetailList
            title={t("github.app")}
            action={
              app.html_url && (
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={
                    <a href={app.html_url} target="_blank" rel="noreferrer" />
                  }
                >
                  <ExternalLinkIcon data-icon="inline-start" />
                  {t("github.open")}
                </Button>
              )
            }
            items={[
              {
                label: t("github.slug"),
                value: (
                  <code className="font-mono text-xs">{app.slug ?? "–"}</code>
                ),
              },
              {
                label: t("github.appId"),
                value: (
                  <span className="tabular-nums">{app.app_id ?? "–"}</span>
                ),
              },
              {
                label: t("github.created"),
                value: app.created_at
                  ? date.format(new Date(app.created_at))
                  : "–",
              },
            ]}
            columns={3}
          />
          <ActionForm
            action={deleteGitHubApp}
            title={t("github.disconnect")}
            description={t("github.disconnectHint")}
            submit={t("github.disconnect")}
            confirm={t("github.disconnectConfirm")}
            variant="destructive"
            danger
          />
        </>
      ) : code ? (
        <ActionForm
          action={finishGitHubApp.bind(null, code)}
          title={t("github.finish")}
          description={t("github.finishHint")}
          submit={t("github.finishButton")}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t("github.create")}</CardTitle>
            <CardDescription>{t("github.createHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            <CreateAppButton />
          </CardContent>
        </Card>
      )}
    </>
  )
}
