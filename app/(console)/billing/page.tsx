import { LockKeyholeIcon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/app/action-form"
import { CopyValue } from "@/components/app/copy-button"
import { SectionCard } from "@/components/app/section-card"
import { CheckboxField, SelectField, TextField } from "@/components/page/fields"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge } from "@/components/opngw/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { BillingSettings } from "@/lib/types"

import { removeProvider, saveBillingSettings, saveProvider } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("billing.title") }
}

/**
 * The installation's billing (ADR-0110): the switch (off: tenants see their usage only), currency
 * and dunning periods, and the payment provider whose credentials are sealed in the vault.
 */
export default async function BillingSettingsPage() {
  await requirePlatformAdmin()
  const [t, locale, settings] = await Promise.all([
    getT(),
    getLocale(),
    load<BillingSettings>("/platform/billing"),
  ])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const provider = settings.provider
  return (
    <>
      <PageHeader title={t("billing.title")} description={t("billing.hint")}>
        <StatusBadge tone={settings.enabled ? "success" : "neutral"}>
          {settings.enabled ? t("billing.on") : t("billing.off")}
        </StatusBadge>
      </PageHeader>

      <ActionForm
        title={t("billing.settings")}
        description={
          settings.enabled && settings.enabled_at
            ? t("billing.enabledSince", {
                date: date.format(new Date(settings.enabled_at)),
              })
            : t("billing.settingsHint")
        }
        action={saveBillingSettings}
        submit={t("common.save")}
      >
        <CheckboxField
          name="enabled"
          label={t("billing.enabled")}
          description={t("billing.enabledHint")}
          defaultChecked={settings.enabled}
        />
        <div className="grid gap-4 sm:grid-cols-4">
          <TextField
            name="currency"
            label={t("billing.currency")}
            description={t("billing.currencyHint")}
            defaultValue={settings.currency}
            required
            minLength={3}
            maxLength={3}
          />
          <TextField
            name="due_days"
            type="number"
            label={t("billing.dueDays")}
            description={t("billing.dueDaysHint")}
            defaultValue={settings.due_days}
            min={0}
            max={90}
            required
          />
          <TextField
            name="grace_days"
            type="number"
            label={t("billing.graceDays")}
            description={t("billing.graceDaysHint")}
            defaultValue={settings.grace_days}
            min={0}
            max={90}
            required
          />
          <TextField
            name="read_only_days"
            type="number"
            label={t("billing.readOnlyDays")}
            description={t("billing.readOnlyDaysHint")}
            defaultValue={settings.read_only_days}
            min={0}
            max={365}
            required
          />
        </div>
      </ActionForm>

      <SectionCard
        title={t("billing.provider")}
        description={
          provider
            ? t("billing.providerConnected", {
                provider: t(`billing.provider.${provider.provider}`),
              })
            : t("billing.providerNone")
        }
        action={
          provider && (
            <StatusBadge tone={provider.test_mode ? "warning" : "success"}>
              {provider.test_mode
                ? t("billing.testMode")
                : t("billing.liveMode")}
            </StatusBadge>
          )
        }
      >
        <div className="flex flex-col gap-2 text-sm">
          <span className="font-medium">{t("billing.webhookUrl")}</span>
          <CopyValue value={settings.webhook_url} />
          <span className="text-muted-foreground">
            {t("billing.webhookUrlHint")}
          </span>
        </div>
      </SectionCard>

      <Alert>
        <LockKeyholeIcon />
        <AlertDescription>{t("billing.credentialsHint")}</AlertDescription>
      </Alert>

      <ActionForm
        title={provider ? t("billing.replaceProvider") : t("billing.connect")}
        description={t("billing.connectHint")}
        action={saveProvider}
        submit={t("common.save")}
      >
        <SelectField
          name="provider"
          label={t("billing.provider")}
          defaultValue={provider?.provider ?? "stripe"}
          options={[
            { value: "stripe", label: t("billing.provider.stripe") },
            { value: "mollie", label: t("billing.provider.mollie") },
          ]}
        />
        <TextField
          name="api_key"
          type="password"
          label={t("billing.apiKey")}
          description={t("billing.apiKeyHint")}
          autoComplete="off"
          required
        />
        <TextField
          name="webhook_secret"
          type="password"
          label={t("billing.webhookSecret")}
          description={t("billing.webhookSecretHint")}
          autoComplete="off"
        />
      </ActionForm>

      {provider && (
        <ActionForm
          title={t("billing.removeProvider")}
          description={t("billing.removeProviderHint")}
          action={removeProvider}
          submit={t("billing.removeProvider")}
          confirm={t("billing.removeProviderConfirm")}
          danger
          variant="destructive"
        />
      )}
    </>
  )
}
