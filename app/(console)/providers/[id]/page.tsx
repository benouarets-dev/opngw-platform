import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { ActionForm } from "@/components/app/action-form"
import { DangerZone } from "@/components/opngw/danger-zone"
import { PageHeader } from "@/components/opngw/page-header"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { FormState } from "@/lib/types"

import { deleteProvider, updateProvider } from "../actions"
import { providerOf } from "../catalog"
import { ProviderWizard } from "../provider-wizard"
import type { InfrastructureProvider, PlatformSecret } from "../types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("providers.edit") }
}

/** One provider: its settings in the setup wizard and the danger zone to delete it. */
export default async function ProviderPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requirePlatformAdmin()
  const [{ id }, t, locale, providers, secrets] = await Promise.all([
    params,
    getT(),
    getLocale(),
    load<InfrastructureProvider[]>("/platform/infrastructure/providers"),
    load<PlatformSecret[]>("/platform/secrets"),
  ])
  const provider = providers.find((p) => p.id === id)
  if (!provider) notFound()
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })

  async function save(state: FormState, formData: FormData) {
    "use server"
    const result = await updateProvider(id, state, formData)
    if (result.error) return result
    redirect("/providers")
  }
  async function remove(state: FormState) {
    "use server"
    const result = await deleteProvider(id, state)
    if (result.error) return result
    redirect("/providers")
  }

  return (
    <>
      <PageHeader
        title={provider.name}
        badge={
          <Badge variant="secondary">
            {t(providerOf(provider.kind).label)}
          </Badge>
        }
        description={t("providers.editHint")}
        meta={
          <>
            <span>
              {t("providers.created")}:{" "}
              {dateTime.format(new Date(provider.created_at))}
            </span>
            <span>
              {t("providers.updated")}:{" "}
              {dateTime.format(new Date(provider.updated_at))}
            </span>
          </>
        }
      />
      <ProviderWizard action={save} secrets={secrets} provider={provider} />
      <DangerZone
        title={t("common.dangerZone")}
        rows={[
          {
            title: t("providers.delete"),
            description: t("providers.deleteConfirm"),
            action: (
              <ActionForm
                action={remove}
                submit={t("common.delete")}
                confirm={t("providers.deleteConfirm")}
                variant="destructive"
              />
            ),
          },
        ]}
      />
    </>
  )
}
