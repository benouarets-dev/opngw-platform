import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CloudIcon } from "lucide-react"

import { ActionForm } from "@/components/action-form"
import { CreateDialog } from "@/components/create-dialog"
import { PageHeader } from "@/components/page-header"
import { SettingsCard, SettingsRow } from "@/components/settings-list"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { getMe } from "@/lib/session"

import { createProvider, deleteProvider, updateProvider } from "./actions"
import {
  ProviderFields,
  type InfrastructureProvider,
  type PlatformSecret,
  type ProviderKind,
} from "./provider-fields"

export const metadata: Metadata = { title: "Infrastructure providers" }

export default async function ProvidersPage() {
  const me = await getMe()
  if (!me.user.platform_admin) notFound()
  const [t, locale, providers, secrets] = await Promise.all([
    getT(),
    getLocale(),
    load<InfrastructureProvider[]>("/platform/infrastructure/providers"),
    load<PlatformSecret[]>("/platform/secrets"),
  ])
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const kindLabel = (kind: ProviderKind) =>
    t(
      kind === "hetzner_cloud"
        ? "providers.hetzner"
        : kind === "proxmox"
          ? "providers.proxmox"
          : "providers.docker"
    )

  return (
    <>
      <PageHeader
        icon={CloudIcon}
        title={t("providers.title")}
        description={t("providers.hint")}
      >
        <CreateDialog
          trigger={t("providers.create")}
          title={t("providers.create")}
          description={t("providers.createHint")}
          action={createProvider}
          submit={t("common.save")}
          manualSubmit
        >
          <ProviderFields secrets={secrets} />
        </CreateDialog>
      </PageHeader>
      {providers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <CloudIcon className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {t("providers.empty")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <SettingsCard>
          {providers.map((provider) => {
            const secret = secrets.find(
              (item) => item.id === provider.credentials_secret_id
            )
            return (
              <SettingsRow
                key={provider.id}
                label={provider.name}
                description={
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Badge variant="secondary">
                      {kindLabel(provider.kind)}
                    </Badge>
                    <span>
                      {provider.kind === "docker" && !secret
                        ? t("providers.dockerNoSecret")
                        : `${t("providers.secret")}: ${secret?.name ?? t("providers.noCredentials")}`}
                    </span>
                    <span>
                      {t("providers.updated")}:{" "}
                      {date.format(new Date(provider.updated_at))}
                    </span>
                  </span>
                }
                className="gap-4"
              >
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {provider.has_credentials && (
                    <Badge variant="secondary">{t("secrets.stored")}</Badge>
                  )}
                  <CreateDialog
                    compact
                    trigger={t("providers.edit")}
                    title={`${t("providers.edit")}: ${provider.name}`}
                    action={updateProvider.bind(null, provider.id)}
                    submit={t("common.save")}
                    manualSubmit
                  >
                    <ProviderFields secrets={secrets} provider={provider} />
                  </CreateDialog>
                  <ActionForm
                    action={deleteProvider.bind(null, provider.id)}
                    submit={t("common.delete")}
                    confirm={t("providers.deleteConfirm")}
                    variant="ghost"
                    size="sm"
                  />
                </div>
              </SettingsRow>
            )
          })}
        </SettingsCard>
      )}
    </>
  )
}
