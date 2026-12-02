import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  KeyRoundIcon,
  LockKeyholeIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"

import { ActionForm } from "@/components/action-form"
import { CreateDialog } from "@/components/create-dialog"
import { PageHeader } from "@/components/page-header"
import { TextAreaField, TextField } from "@/components/field"
import { SettingsCard, SettingsRow } from "@/components/settings-list"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { getMe } from "@/lib/session"

import { createSecret, deleteSecret, replaceSecret } from "./actions"

export const metadata: Metadata = { title: "Secret management" }

interface PlatformSecret {
  id: string
  name: string
  description: string
  has_value: boolean
  created_at: string
  updated_at: string
}

export default async function SecretsPage() {
  const me = await getMe()
  if (!me.user.platform_admin) notFound()
  const [t, locale, secrets] = await Promise.all([
    getT(),
    getLocale(),
    load<PlatformSecret[]>("/platform/secrets"),
  ])
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })

  return (
    <>
      <PageHeader
        icon={KeyRoundIcon}
        title={t("secrets.title")}
        description={t("secrets.hint")}
      >
        <CreateDialog
          trigger={t("secrets.create")}
          title={t("secrets.create")}
          description={t("secrets.createHint")}
          action={createSecret}
          submit={t("common.save")}
        >
          <TextField
            name="name"
            label={t("secrets.name")}
            required
            maxLength={100}
            autoComplete="off"
            placeholder="hetzner-cloud-api"
          />
          <TextAreaField
            name="description"
            label={t("secrets.description")}
            maxLength={500}
            rows={2}
            placeholder={t("secrets.description")}
          />
          <TextAreaField
            name="value"
            label={t("secrets.value")}
            hint={t("secrets.valueHint")}
            required
            maxLength={65_536}
            rows={5}
            autoComplete="new-password"
            spellCheck={false}
            className="font-mono"
          />
        </CreateDialog>
      </PageHeader>
      <Card className="gap-0 border-primary/20 bg-primary/5 py-0">
        <CardContent className="flex items-start gap-3 py-4">
          <LockKeyholeIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-sm text-muted-foreground">
            {t("secrets.valueHint")}
          </p>
        </CardContent>
      </Card>
      {secrets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <KeyRoundIcon className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {t("secrets.empty")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <SettingsCard>
          {secrets.map((secret) => (
            <SettingsRow
              key={secret.id}
              label={secret.name}
              description={
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{secret.description || t("secrets.title")}</span>
                  <span>
                    {t("secrets.updated")}:{" "}
                    {date.format(new Date(secret.updated_at))}
                  </span>
                </span>
              }
              className="gap-4"
            >
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Badge variant="secondary">{t("secrets.stored")}</Badge>
                <CreateDialog
                  iconOnly
                  triggerIcon={
                    <PencilIcon aria-hidden="true" className="size-4" />
                  }
                  trigger={t("secrets.replace")}
                  title={`${t("secrets.replace")}: ${secret.name}`}
                  description={t("secrets.replaceHint")}
                  action={replaceSecret.bind(null, secret.id)}
                  submit={t("common.save")}
                >
                  <TextAreaField
                    name="value"
                    label={t("secrets.value")}
                    hint={t("secrets.valueHint")}
                    required
                    maxLength={65_536}
                    rows={5}
                    autoComplete="new-password"
                    spellCheck={false}
                    className="font-mono"
                  />
                </CreateDialog>
                <ActionForm
                  action={deleteSecret.bind(null, secret.id)}
                  submit={
                    <>
                      <Trash2Icon aria-hidden="true" className="size-4" />
                      <span className="sr-only">{t("common.delete")}</span>
                    </>
                  }
                  confirm={t("secrets.deleteConfirm")}
                  confirmSubmit={t("common.delete")}
                  variant="outline"
                  size="icon-sm"
                />
              </div>
            </SettingsRow>
          ))}
        </SettingsCard>
      )}
    </>
  )
}
