"use client"

import { DownloadIcon } from "lucide-react"
import * as React from "react"
import { useFormStatus } from "react-dom"
import { toast } from "sonner"

import { SecretValue } from "@/components/secret-value"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useI18n } from "@/lib/i18n/client"
import type { FormState } from "@/lib/types"

type Action = (state: FormState, formData: FormData) => Promise<FormState>
type ButtonProps = React.ComponentProps<typeof Button>

export function SubmitButton({
  children,
  pendingLabel,
  variant,
  size,
}: {
  children: React.ReactNode
  pendingLabel?: string
  variant?: ButtonProps["variant"]
  size?: ButtonProps["size"]
}) {
  const { pending } = useFormStatus()
  const { t } = useI18n()
  return (
    <Button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      variant={variant}
      size={size}
    >
      {pending && <Spinner />}
      {pending ? (pendingLabel ?? t("common.saving")) : children}
    </Button>
  )
}

/** Submit button that asks first (actions that cannot be undone). */
function ConfirmButton({
  children,
  confirm,
  confirmSubmit,
  form,
  variant,
  size,
}: {
  children: React.ReactNode
  confirm: string
  confirmSubmit?: React.ReactNode
  form: React.RefObject<HTMLFormElement | null>
  variant?: ButtonProps["variant"]
  size?: ButtonProps["size"]
}) {
  const { pending } = useFormStatus()
  const { t } = useI18n()
  const [open, setOpen] = React.useState(false)
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            disabled={pending}
            variant={variant}
            size={size}
          />
        }
      >
        {pending && <Spinner />}
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("common.confirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{confirm}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              setOpen(false)
              form.current?.requestSubmit()
            }}
          >
            {confirmSubmit ?? children}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * A form bound to a Server Action: pending state, error of the last submission, a toast on success,
 * one-time secrets and downloads; asks first when `confirm` is set. Works without JavaScript too
 * (then without the confirmation dialog).
 */
export function ActionForm({
  action,
  children,
  submit,
  pendingLabel,
  success,
  variant,
  size,
  className,
  confirm,
  confirmSubmit,
  onSuccess,
  hideSubmit,
}: {
  action: Action
  children?: React.ReactNode
  submit: React.ReactNode
  /** Called after a successful submission without a one-time secret or download. */
  onSuccess?: () => void
  /** A child renders its own SubmitButton (multi-step forms). */
  hideSubmit?: boolean
  pendingLabel?: string
  /** Toast after success; defaults to "Saved". Pass `false` for none. */
  success?: string | false
  variant?: ButtonProps["variant"]
  size?: ButtonProps["size"]
  className?: string
  /** Asks before submitting (for actions that cannot be undone). */
  confirm?: string
  /** Visible label in the confirmation dialog when the trigger is icon-only. */
  confirmSubmit?: React.ReactNode
}) {
  const { t } = useI18n()
  const form = React.useRef<HTMLFormElement>(null)
  // The toast is raised in the action wrapper itself, not in an effect.
  const [state, formAction] = React.useActionState(
    async (previous: FormState, formData: FormData) => {
      const result = await action(previous, formData)
      if (result.ok && !result.secret && !result.download) {
        if (success !== false) toast.success(success ?? t("common.saved"))
        onSuccess?.()
      }
      return result
    },
    {}
  )
  return (
    <form
      ref={form}
      action={formAction}
      className={className ?? "flex flex-col gap-4"}
    >
      {children}
      {!hideSubmit && (
        <div>
          {confirm ? (
            <ConfirmButton
              confirm={confirm}
              confirmSubmit={confirmSubmit}
              form={form}
              variant={variant}
              size={size}
            >
              {submit}
            </ConfirmButton>
          ) : (
            <SubmitButton
              pendingLabel={pendingLabel}
              variant={variant}
              size={size}
            >
              {submit}
            </SubmitButton>
          )}
        </div>
      )}
      {state.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.download && (
        <Alert>
          <DownloadIcon />
          <AlertTitle>{t("common.downloadOnce")}</AlertTitle>
          <AlertDescription>
            <Button
              variant="outline"
              size="sm"
              render={
                <a
                  download={state.download.name}
                  href={`data:${state.download.type};base64,${state.download.base64}`}
                />
              }
            >
              <DownloadIcon />
              {state.download.name}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {state.secret && (
        <Alert className="w-full">
          <AlertTitle>{t("common.copyOnce")}</AlertTitle>
          <AlertDescription className="w-full min-w-0">
            <SecretValue value={state.secret} />
          </AlertDescription>
        </Alert>
      )}
    </form>
  )
}
