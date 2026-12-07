import { XIcon } from "lucide-react"

import { cancelDeletion } from "@/app/(console)/deletions/actions"
import { ActionForm } from "@/components/app/action-form"
import { Countdown } from "@/components/deletions/countdown"
import { StatusBadge } from "@/components/opngw/status-badge"
import { Button } from "@/components/ui/button"
import type { Translate } from "@/lib/i18n"
import type { DeletionView } from "@/lib/types"

// Server pieces of a scheduled deletion (opngw ADR-0164 addendum): the badge with its countdown,
// the details line and the cancel button.

/** "Scheduled for deletion" (or "Deleting") with the time left. */
export function DeletionBadge({
  t,
  view,
}: {
  t: Translate
  view: DeletionView
}) {
  const running = view.state === "running"
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <StatusBadge tone="danger" pulse={running}>
        {running ? t("deletions.running") : t("deletions.scheduled")}
      </StatusBadge>
      {!running && (
        <Countdown runAt={view.run_at} secondsLeft={view.seconds_left} />
      )}
    </span>
  )
}

/** "Runs on <date> · in <countdown> · suspended: yes". */
export function DeletionDetails({
  t,
  locale,
  view,
}: {
  t: Translate
  locale: string
  view: DeletionView
}) {
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(view.run_at))
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>{t("deletions.runsOn", { date })}</span>
      <span aria-hidden>·</span>
      <span className="inline-flex items-center gap-1">
        {t("deletions.in")}
        <Countdown runAt={view.run_at} secondsLeft={view.seconds_left} />
      </span>
      <span aria-hidden>·</span>
      <span>
        {view.suspend
          ? t("deletions.suspendedYes")
          : t("deletions.suspendedNo")}
      </span>
    </span>
  )
}

/** Cancels a scheduled deletion; disabled once it runs. */
export function CancelDeletion({
  t,
  view,
  size,
}: {
  t: Translate
  view: DeletionView
  size?: "sm" | "default"
}) {
  if (view.state === "running")
    return (
      <Button variant="outline" size={size} disabled>
        <XIcon data-icon="inline-start" />
        {t("deletions.cancel")}
      </Button>
    )
  return (
    <ActionForm
      action={cancelDeletion.bind(null, view.id)}
      submit={t("deletions.cancel")}
      confirm={t("deletions.cancelConfirm", {
        name: view.tenant_name ?? view.organization_name ?? view.id,
      })}
      variant="outline"
      size={size}
      success={false}
    />
  )
}
