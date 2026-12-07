"use client"

import {
  CalendarClockIcon,
  SmartphoneIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from "lucide-react"
import * as React from "react"

import type { DeleteNowState } from "@/app/(console)/deletions/actions"
import type { Action, FormState } from "@/components/app/action-form"
import { Countdown, useNow } from "@/components/deletions/countdown"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { localToRfc3339, rfc3339ToLocal } from "@/lib/deletion-view"
import { useI18n } from "@/lib/i18n/client"
import type { MessageKey } from "@/lib/i18n/en"
import type { DeletionBlocker, DeletionPreview } from "@/lib/types"

/** Labels of the known blocker kinds; unknown kinds show their raw name. */
const KINDS: Record<string, MessageKey> = {
  applications: "orgDelete.kind.applications",
  postgres: "orgDelete.kind.postgres",
  databases: "orgDelete.kind.databases",
  buckets: "orgDelete.kind.buckets",
  managed_dns_records: "orgDelete.kind.managedDnsRecords",
  registry_repositories: "orgDelete.kind.registryRepositories",
  github_installations: "orgDelete.kind.githubInstallations",
  domains: "orgDelete.kind.domains",
}

type NowAction = (
  state: DeleteNowState,
  formData: FormData
) => Promise<DeleteNowState>

/** The earliest date a deletion may be scheduled for: an hour ahead, plus a minute of slack. */
const MIN_AHEAD_MS = 61 * 60 * 1000

/**
 * "Delete…" of a tenant or an organization (opngw ADR-0164 addendum): on a date (at least an
 * hour ahead, suspended until then unless unticked) or now (type the name, then approve the
 * number in the opngw app). Says what happens to the organization, above all for its last tenant.
 * The forms live inside the dialog, so every opening starts afresh.
 */
export function DeleteDialog({
  id,
  title,
  description,
  trigger,
  preview,
  blockers,
  schedule,
  now,
}: {
  /** Prefix of the field ids. */
  id: string
  title: string
  description: string
  /** The button that opens the dialog. */
  trigger: React.ReactElement
  preview: DeletionPreview
  /** What an organization still holds; null when unknown, undefined for a tenant. */
  blockers?: DeletionBlocker[] | null
  schedule: Action
  now: NowAction
}) {
  return (
    <Dialog>
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DeletionForms
          id={id}
          preview={preview}
          blockers={blockers}
          schedule={schedule}
          now={now}
        />
      </DialogContent>
    </Dialog>
  )
}

function DeletionForms({
  id,
  preview,
  blockers,
  schedule,
  now,
}: {
  id: string
  preview: DeletionPreview
  blockers?: DeletionBlocker[] | null
  schedule: Action
  now: NowAction
}) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col gap-4">
      <Alert variant={preview.last_tenant ? "destructive" : "default"}>
        {preview.last_tenant && <TriangleAlertIcon />}
        <AlertDescription>{preview.organization_after}</AlertDescription>
      </Alert>
      {blockers === null && (
        <p className="text-sm text-muted-foreground">
          {t("deletions.blockersUnknown")}
        </p>
      )}
      {blockers?.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("orgDelete.empty")}</p>
      )}
      {blockers && blockers.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">{t("orgDelete.blockers")}</p>
          <ul className="flex flex-col divide-y rounded-lg border text-sm">
            {blockers.map((b) => (
              <li
                key={b.kind}
                className="flex items-center justify-between gap-4 px-3 py-2"
              >
                <span>
                  {b.kind in KINDS ? (
                    t(KINDS[b.kind])
                  ) : (
                    <code className="font-mono text-xs">{b.kind}</code>
                  )}
                </span>
                <span className="font-mono tabular-nums">{b.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Tabs defaultValue="date">
        <TabsList className="w-full">
          <TabsTrigger value="date">
            <CalendarClockIcon />
            {t("deletions.onDate")}
          </TabsTrigger>
          <TabsTrigger value="now">
            <Trash2Icon />
            {t("deletions.now")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="date" className="pt-2">
          <ScheduleForm id={id} action={schedule} />
        </TabsContent>
        <TabsContent value="now" className="pt-2">
          <NowForm id={id} confirm={preview.confirm} action={now} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

/** The date (browser time, sent as RFC 3339) and whether to suspend until then. */
function ScheduleForm({ id, action }: { id: string; action: Action }) {
  const { t } = useI18n()
  const [state, formAction, pending] = React.useActionState<
    FormState,
    FormData
  >(action, {})
  const [local, setLocal] = React.useState("")
  const [suspend, setSuspend] = React.useState(true)
  const current = useNow(0)
  const at = localToRfc3339(local)
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor={`${id}-at`}>{t("deletions.at")}</FieldLabel>
        <Input
          id={`${id}-at`}
          type="datetime-local"
          value={local}
          min={current ? rfc3339ToLocal(current + MIN_AHEAD_MS) : undefined}
          onChange={(e) => setLocal(e.target.value)}
          required
        />
        <FieldDescription>{t("deletions.atHint")}</FieldDescription>
      </Field>
      <input type="hidden" name="at" value={at} />
      <Field orientation="horizontal">
        <Checkbox
          id={`${id}-suspend`}
          checked={suspend}
          onCheckedChange={(checked) => setSuspend(checked === true)}
        />
        <FieldContent>
          <FieldLabel htmlFor={`${id}-suspend`} className="font-normal">
            {t("deletions.suspend")}
          </FieldLabel>
          <FieldDescription>{t("deletions.suspendHint")}</FieldDescription>
        </FieldContent>
      </Field>
      <input type="hidden" name="suspend" value={String(suspend)} />
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <DialogFooter>
        <DialogClose
          render={<Button variant="outline">{t("common.cancel")}</Button>}
        />
        <Button type="submit" variant="destructive" disabled={!at || pending}>
          <CalendarClockIcon data-icon="inline-start" />
          {pending ? t("deletions.scheduling") : t("deletions.schedule")}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Type the name, then approve the number in the opngw app and send the request again. */
function NowForm({
  id,
  confirm,
  action,
}: {
  id: string
  confirm: string
  action: NowAction
}) {
  const { t } = useI18n()
  const [state, formAction, pending] = React.useActionState(action, {})
  const [typed, setTyped] = React.useState("")
  const step = state.stepUp
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor={`${id}-confirm`}>
          {t("deletions.type", { name: confirm })}
        </FieldLabel>
        <Input
          id={`${id}-confirm`}
          name="confirm"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          required
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
        />
      </Field>
      <input type="hidden" name="mfa_challenge" value={step?.challenge ?? ""} />
      {step ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border p-4 text-center">
          {state.notApproved && (
            <p className="text-sm text-muted-foreground">
              {t("deletions.notApproved")}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            {t("deletions.approveHint")}
          </p>
          <output
            aria-label={t("deletions.numberLabel")}
            className="font-mono text-5xl font-semibold tracking-tight tabular-nums"
          >
            {step.number}
          </output>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <SmartphoneIcon className="size-3.5" />
            {t("deletions.expiresIn")}{" "}
            {/* Rendered in the browser only (dialog): the server count is unused. */}
            <Countdown runAt={step.expires_at} secondsLeft={0} />
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("deletions.nowHint")}
        </p>
      )}
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <DialogFooter>
        <DialogClose
          render={<Button variant="outline">{t("common.cancel")}</Button>}
        />
        <Button
          type="submit"
          variant="destructive"
          disabled={typed.trim() !== confirm || pending}
        >
          <Trash2Icon data-icon="inline-start" />
          {pending
            ? t("orgDelete.deleting")
            : step
              ? t("deletions.approved")
              : t("deletions.deleteNow")}
        </Button>
      </DialogFooter>
    </form>
  )
}
