import { ShieldCheckIcon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/action-form"
import { TextField } from "@/components/field"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getT } from "@/lib/i18n/server"

import { eraseAccount, exportAccount } from "./actions"

export const metadata: Metadata = { title: "Data subject requests" }

/**
 * Requests of people about their accounts (GDPR Art. 15 and 17, ADR-0039): export everything
 * stored about an account, or erase it. Both are recorded in the audit log.
 */
export default async function PrivacyPage() {
  const t = await getT()
  return (
    <>
      <PageHeader
        icon={ShieldCheckIcon}
        title={t("privacy.title")}
        description={t("privacy.hint")}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("privacy.export")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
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
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("privacy.erase")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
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
          </CardContent>
        </Card>
      </div>
    </>
  )
}
