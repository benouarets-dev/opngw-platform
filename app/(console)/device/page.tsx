import {
  CheckCircle2Icon,
  TerminalIcon,
  TriangleAlertIcon,
  XCircleIcon,
} from "lucide-react"
import type { Metadata } from "next"
import type { ReactNode } from "react"

import { DeviceApproval } from "@/components/app/device-approval"
import { EmptyState } from "@/components/opngw/empty-state"
import { PageHeader } from "@/components/opngw/page-header"
import { TextField } from "@/components/page/fields"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { ApiError, load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"

import { approveDevice, denyDevice } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("device.title") }
}

/** A pending device login as the platform surface shows it (`GET /api/v1/device/{code}`). */
interface PlatformDevice {
  user_code: string
  client: string
  access: string
  host: string | null
  ip: string | null
  created_at: string
  expires_at: string
  status: "pending" | "approved" | "denied"
}

/**
 * Where `opngw login --platform` sends the platform admin (opngw ADR-0089 addendum). The admin
 * types the code from the terminal (the tool sends no link with the code), sees which device asks
 * (host, address, time) and approves with a confirmation in the opngw app, or denies.
 */
export default async function DevicePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; done?: string }>
}) {
  const [{ code, done }, t, locale] = await Promise.all([
    searchParams,
    getT(),
    getLocale(),
  ])
  const header = (
    <PageHeader title={t("device.title")} description={t("device.hint")} />
  )
  if (done === "approved" || done === "denied") {
    return (
      <>
        {header}
        <EmptyState
          icon={done === "approved" ? CheckCircle2Icon : XCircleIcon}
          title={
            done === "approved" ? t("device.approved") : t("device.denied")
          }
        />
      </>
    )
  }
  const entry = (
    <form className="max-w-sm">
      <Card>
        <CardContent>
          <TextField
            name="code"
            label={t("device.enter")}
            required
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="ABCD-EFGH"
            className="font-mono uppercase"
          />
        </CardContent>
        <CardFooter className="justify-end bg-muted/30">
          <Button type="submit">{t("device.lookup")}</Button>
        </CardFooter>
      </Card>
    </form>
  )
  if (!code) {
    return (
      <>
        {header}
        {entry}
      </>
    )
  }
  const device = await load<PlatformDevice>(
    `/device/${encodeURIComponent(code.trim().toUpperCase())}`
  ).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  })
  if (!device || device.status !== "pending") {
    return (
      <>
        {header}
        <div className="flex flex-col gap-6">
          <EmptyState icon={TerminalIcon} title={t("device.unknown")} />
          {entry}
        </div>
      </>
    )
  }
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "medium",
  })
  const rows: [string, ReactNode][] = [
    [t("device.code"), <code key="c">{device.user_code}</code>],
    [t("device.client"), device.client],
    [t("device.host"), device.host ?? t("device.unnamed")],
    [t("device.address"), <code key="a">{device.ip ?? "—"}</code>],
    [t("device.requested"), date.format(new Date(device.created_at))],
    [t("device.expires"), date.format(new Date(device.expires_at))],
  ]
  return (
    <>
      {header}
      <Card className="max-w-xl">
        <CardContent className="flex flex-col gap-4">
          <Alert>
            <TriangleAlertIcon />
            <AlertDescription>{t("device.warning")}</AlertDescription>
          </Alert>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
        <DeviceApproval
          approve={approveDevice.bind(null, device.user_code)}
          deny={denyDevice.bind(null, device.user_code)}
        />
      </Card>
    </>
  )
}
