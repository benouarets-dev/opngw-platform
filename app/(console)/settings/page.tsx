import {
  BanIcon,
  KeyRoundIcon,
  MonitorSmartphoneIcon,
  Trash2Icon,
} from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/app/action-form"
import { DeviceTable, type Device } from "@/components/app/device-table"
import { Pager } from "@/components/app/pager"
import { AppPairing } from "@/components/auth/app-pairing"
import { DataTable } from "@/components/app/data-table"
import { NameCell } from "@/components/app/name-cell"
import { PageHeader } from "@/components/opngw/page-header"
import { TocLayout } from "@/components/page/layouts"
import { SectionCard } from "@/components/app/section-card"
import { Badge } from "@/components/ui/badge"
import { CardFooter } from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { PAGE_SIZE, pageOf } from "@/lib/paging"

import {
  createPairing,
  endAllSessions,
  generateRecoveryCodes,
  pairingStatus,
  removeDevice,
  removePasskey,
  revokeSession,
} from "./actions"
import { AddPasskey } from "./add-passkey"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("settings.title") }
}

interface PasskeyInfo {
  id: string
  name: string
  created_at: string
  last_used_at: string | null
}

interface SessionInfo {
  id: string
  created_at: string
  last_seen_at: string
  expires_at: string
  persistent: boolean
  current: boolean
}

/**
 * The signed-in person's account: passkeys, sessions, the phones connected through the opngw app
 * or Authenticator (`?devices=` pages them) and recovery codes.
 */
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ devices?: string }>
}) {
  const devicePage = pageOf((await searchParams).devices)
  const [t, locale, passkeys, recovery, sessions, devices] = await Promise.all([
    getT(),
    getLocale(),
    load<PasskeyInfo[]>("/me/passkeys"),
    load<{ remaining: number }>("/me/recovery-codes"),
    load<SessionInfo[]>("/account/sessions"),
    load<{ devices: Device[]; total: number }>(
      `/me/app-devices?page=${devicePage}&per_page=${PAGE_SIZE}`
    ),
  ])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const sections = [
    { id: "passkeys", label: t("settings.passkeys") },
    { id: "sessions", label: t("sessions.title") },
    { id: "devices", label: t("pairing.title") },
    { id: "recovery", label: t("recovery.title") },
  ]

  return (
    <>
      <PageHeader
        title={t("settings.title")}
        description={t("settings.hint")}
      />
      <TocLayout toc={sections} label={t("settings.sections")}>
        <SectionCard
          id="passkeys"
          flush
          title={t("settings.passkeys")}
          description={t("settings.passkeysHint")}
          className="pb-0"
        >
          <DataTable
            id="passkeys"
            bare
            columns={[
              { id: "name", header: t("settings.passkeyName"), sortable: true },
              { id: "created", header: t("settings.created"), sortable: true },
              {
                id: "lastUsed",
                header: t("settings.lastUsed"),
                sortable: true,
              },
              { id: "actions", header: "", align: "right", className: "w-0" },
            ]}
            rows={passkeys.map((p) => ({
              id: p.id,
              sortValues: {
                name: p.name,
                created: p.created_at,
                lastUsed: p.last_used_at,
              },
              cells: {
                name: <NameCell icon={KeyRoundIcon}>{p.name}</NameCell>,
                created: date.format(new Date(p.created_at)),
                lastUsed: p.last_used_at
                  ? date.format(new Date(p.last_used_at))
                  : t("nodes.never"),
                actions:
                  passkeys.length > 1 ? (
                    <ActionForm
                      action={removePasskey.bind(null, p.id)}
                      submit={t("common.delete")}
                      confirm={t("settings.removePasskeyConfirm", {
                        name: p.name,
                      })}
                      icon={<Trash2Icon />}
                      variant="destructive"
                    />
                  ) : null,
              },
            }))}
            empty={t("settings.noPasskeys")}
            emptyIcon={KeyRoundIcon}
          />
          <CardFooter className="mt-4 border-t bg-muted/30 py-4">
            <AddPasskey />
          </CardFooter>
        </SectionCard>
        <SectionCard
          id="sessions"
          flush
          title={t("sessions.title")}
          description={t("sessions.hint")}
          action={
            <ActionForm
              action={endAllSessions}
              submit={t("nav.signOutEverywhere")}
              success={false}
              variant="outline"
              size="sm"
            />
          }
        >
          <DataTable
            id="sessions"
            bare
            columns={[
              { id: "kind", header: t("sessions.kind") },
              { id: "started", header: t("sessions.started"), sortable: true },
              {
                id: "lastSeen",
                header: t("sessions.lastSeen"),
                sortable: true,
              },
              { id: "expires", header: t("sessions.expires"), sortable: true },
              { id: "actions", header: "", align: "right", className: "w-0" },
            ]}
            rows={sessions.map((s) => ({
              id: s.id,
              sortValues: {
                started: s.created_at,
                lastSeen: s.last_seen_at,
                expires: s.expires_at,
              },
              cells: {
                kind: (
                  <NameCell
                    icon={MonitorSmartphoneIcon}
                    extra={
                      s.current && (
                        <Badge variant="secondary">
                          {t("sessions.current")}
                        </Badge>
                      )
                    }
                  >
                    {s.persistent
                      ? t("sessions.persistent")
                      : t("sessions.temporary")}
                  </NameCell>
                ),
                started: date.format(new Date(s.created_at)),
                lastSeen: date.format(new Date(s.last_seen_at)),
                expires: date.format(new Date(s.expires_at)),
                actions: s.current ? null : (
                  <ActionForm
                    action={revokeSession.bind(null, s.id)}
                    submit={t("sessions.revoke")}
                    confirm={t("sessions.revokeConfirm")}
                    icon={<BanIcon />}
                    variant="destructive"
                  />
                ),
              },
            }))}
            empty={t("sessions.empty")}
            emptyIcon={MonitorSmartphoneIcon}
          />
        </SectionCard>
        <SectionCard
          id="devices"
          flush
          title={t("pairing.title")}
          description={t("pairing.hint")}
          action={
            <div className="flex flex-wrap gap-2">
              <AppPairing
                client="app"
                create={createPairing}
                status={pairingStatus}
              />
              <AppPairing
                client="authenticator"
                create={createPairing}
                status={pairingStatus}
              />
            </div>
          }
        >
          <DeviceTable
            id="devices"
            devices={devices.devices}
            remove={removeDevice}
            footer={
              <Pager page={devicePage} total={devices.total} name="devices" />
            }
          />
        </SectionCard>
        <div id="recovery" className="scroll-mt-20">
          <ActionForm
            action={generateRecoveryCodes}
            title={t("recovery.title")}
            description={t("recovery.hint")}
            hint={t("recovery.remaining", { count: recovery.remaining })}
            submit={t("recovery.generate")}
            confirm={t("recovery.generateConfirm")}
            variant="outline"
          />
        </div>
      </TocLayout>
    </>
  )
}
