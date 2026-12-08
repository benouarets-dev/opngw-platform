"use client"

import { CheckIcon, SmartphoneIcon, XIcon } from "lucide-react"
import * as React from "react"

import type { ApproveState } from "@/app/(console)/device/actions"
import { Countdown } from "@/components/deletions/countdown"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CardFooter } from "@/components/ui/card"
import { useI18n } from "@/lib/i18n/client"

type DeviceAction = (
  state: ApproveState,
  formData: FormData
) => Promise<ApproveState>

/**
 * Approve or deny a platform login of the command line tool: approving shows a number to confirm
 * in the opngw app, then sends the request again with that confirmation.
 */
export function DeviceApproval({
  approve,
  deny,
}: {
  approve: DeviceAction
  deny: DeviceAction
}) {
  const { t } = useI18n()
  const [state, approveAction, approving] = React.useActionState(approve, {})
  const [denied, denyAction, denying] = React.useActionState(deny, {})
  const step = state.stepUp
  const error = state.error ?? denied.error
  return (
    <>
      {step && (
        <div className="mx-6 mb-4 flex flex-col items-center gap-3 rounded-lg border p-4 text-center">
          {state.notApproved && (
            <p className="text-sm text-muted-foreground">
              {t("device.notApproved")}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            {t("device.approveHint")}
          </p>
          <output
            aria-label={t("device.numberLabel")}
            className="font-mono text-5xl font-semibold tracking-tight tabular-nums"
          >
            {step.number}
          </output>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <SmartphoneIcon className="size-3.5" />
            {t("device.expiresIn")}{" "}
            <Countdown runAt={step.expires_at} secondsLeft={0} />
          </p>
        </div>
      )}
      {error && (
        <Alert variant="destructive" className="mx-6 mb-4 w-auto">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <CardFooter className="justify-end gap-2 border-t bg-muted/30 py-4">
        <form action={denyAction}>
          <Button
            type="submit"
            variant="outline"
            disabled={approving || denying}
          >
            <XIcon data-icon="inline-start" />
            {t("device.deny")}
          </Button>
        </form>
        <form action={approveAction}>
          <input
            type="hidden"
            name="mfa_challenge"
            value={step?.challenge ?? ""}
          />
          <Button type="submit" disabled={approving || denying}>
            <CheckIcon data-icon="inline-start" />
            {step ? t("device.approvedInApp") : t("device.approve")}
          </Button>
        </form>
      </CardFooter>
    </>
  )
}
