import type { Metadata } from "next"

import { ActionForm } from "@/components/app/action-form"
import { DeviceTable, type Device } from "@/components/app/device-table"
import { Pager } from "@/components/app/pager"
import { SectionCard } from "@/components/app/section-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ApiError, control } from "@/lib/control"
import { PAGE_SIZE, pageOf } from "@/lib/paging"
import { TextField } from "@/components/page/fields"
import { PageHeader } from "@/components/opngw/page-header"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { eraseAccount, exportAccount, removeUserDevice } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("privacy.title") }
}

/**
 * Requests of people about their accounts (GDPR Art. 15 and 17), both recorded in the audit log,
 * and a person's connected phones (`?devices=<e-mail>&page=`): another person's lost phone can be
 * removed here, one's own only in the settings.
 */
export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ devices?: string; page?: string }>
}) {
  const me = await requirePlatformAdmin()
  const [t, query] = await Promise.all([getT(), searchParams])
  const email = query.devices?.trim() ?? ""
  const page = pageOf(query.page)
  let devices: { devices: Device[]; total: number } | null = null
  let notFound = false
  if (email) {
    try {
      devices = await control<{ devices: Device[]; total: number }>(
        `/platform/users/${encodeURIComponent(email)}/app-devices?page=${page}&per_page=${PAGE_SIZE}`
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) notFound = true
      else throw error
    }
  }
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
      <SectionCard
        id="devices"
        flush
        title={t("pairing.lookupTitle")}
        description={t("pairing.lookupHint")}
      >
        <form method="get" className="flex gap-2 border-b p-4">
          <Input
            name="devices"
            type="email"
            required
            defaultValue={email}
            aria-label={t("common.email")}
            placeholder={t("common.email")}
            className="max-w-sm"
          />
          <Button type="submit" variant="outline">
            {t("pairing.lookup")}
          </Button>
        </form>
        {notFound && (
          <p className="p-4 text-sm text-muted-foreground">
            {t("pairing.lookupUnknown")}
          </p>
        )}
        {devices && (
          <DeviceTable
            id="user-devices"
            devices={devices.devices}
            remove={
              // Own devices only in the settings: a stolen admin session cannot drop its approval.
              email.toLowerCase() === me.user.email.toLowerCase()
                ? undefined
                : removeUserDevice.bind(null, email)
            }
            footer={
              <Pager
                page={page}
                total={devices.total}
                params={{ devices: email }}
              />
            }
          />
        )}
      </SectionCard>
    </>
  )
}
