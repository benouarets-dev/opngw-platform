import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { PageHeader } from "@/components/opngw/page-header"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { FormState } from "@/lib/types"

import { createProvider } from "../actions"
import { ProviderWizard } from "../provider-wizard"
import type { PlatformSecret } from "../types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("providers.create") }
}

/** Adds an infrastructure provider with the setup wizard; back to the list when saved. */
export default async function NewProviderPage() {
  await requirePlatformAdmin()
  const [t, secrets] = await Promise.all([
    getT(),
    load<PlatformSecret[]>("/platform/secrets"),
  ])
  async function create(state: FormState, formData: FormData) {
    "use server"
    const result = await createProvider(state, formData)
    if (result.error) return result
    redirect("/providers")
  }
  return (
    <>
      <PageHeader
        title={t("providers.create")}
        description={t("providers.createHint")}
      />
      <ProviderWizard action={create} secrets={secrets} />
    </>
  )
}
