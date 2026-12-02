import type { Metadata } from "next"

import { ActionForm } from "@/components/action-form"
import { TextField } from "@/components/field"
import { PageHeader } from "@/components/page-header"
import { getT } from "@/lib/i18n/server"

import { eraseAccount, exportAccount } from "./actions"
import { SettingsSection } from "@/components/settings-list"

export const metadata: Metadata = { title: "Data subject requests" }

/**
 * Requests of people about their accounts (GDPR Art. 15 and 17, ADR-0039): export everything
 * stored about an account, or erase it. Both are recorded in the audit log.
 */
export default async function PrivacyPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t("privacy.title")} description={t("privacy.hint")} />
      <div className="grid gap-6 lg:grid-cols-2">
        <SettingsSection title={t("privacy.export")}>
          <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 text-sm">
            <p className="text-muted-foreground">{t("privacy.exportHint")}</p>
            <ActionForm
              action={exportAccount}
              submit={t("privacy.download")}
              success={false}
              variant="outline"
            >
              <TextField
                id="export-email"
                name="email"
                type="email"
                label={t("common.email")}
                required
              />
            </ActionForm>
          </div>
        </SettingsSection>
        <SettingsSection title={t("privacy.erase")}>
          <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 text-sm">
            <p className="text-muted-foreground">{t("privacy.eraseHint")}</p>
            <ActionForm
              action={eraseAccount}
              submit={t("privacy.eraseSubmit")}
              confirm={t("privacy.eraseConfirm")}
              success={t("privacy.erased")}
              variant="destructive"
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
        </SettingsSection>
      </div>
    </>
  )
}
