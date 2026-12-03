import type { Metadata } from "next"

import { ActionForm } from "@/components/page/action-form"
import { TextField } from "@/components/page/fields"
import { PageHeader } from "@/components/page/page-header"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { eraseAccount, exportAccount } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("privacy.title") }
}

/** Requests of people about their accounts (GDPR Art. 15 and 17), both recorded in the audit log. */
export default async function PrivacyPage() {
  await requirePlatformAdmin()
  const t = await getT()
  return (
    <>
      <PageHeader title={t("privacy.title")} description={t("privacy.hint")} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ActionForm
          action={exportAccount}
          title={t("privacy.export")}
          description={t("privacy.exportHint")}
          submit={t("privacy.download")}
          variant="outline"
          success={false}
        >
          <TextField
            id="export-email"
            name="email"
            type="email"
            label={t("common.email")}
            required
          />
        </ActionForm>
        <ActionForm
          action={eraseAccount}
          title={t("privacy.erase")}
          description={t("privacy.eraseHint")}
          submit={t("privacy.eraseSubmit")}
          variant="destructive"
          confirm={t("privacy.eraseConfirm")}
          success={t("privacy.erased")}
          danger
        >
          <TextField
            id="erase-email"
            name="email"
            type="email"
            label={t("common.email")}
            required
          />
        </ActionForm>
      </div>
    </>
  )
}
