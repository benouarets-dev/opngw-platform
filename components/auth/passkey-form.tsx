"use client"

import { AlertCircleIcon } from "lucide-react"
import * as React from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useI18n } from "@/lib/i18n/client"
import type { Ceremony, FormState } from "@/lib/types"
import { cn } from "@/lib/utils"
import { createPasskey, getPasskey, passkeysSupported } from "@/lib/webauthn"

type Started =
  | { ok: true; ceremony: Ceremony }
  | { ok: true; redirect: string }
  | { ok: false; error: string }

/**
 * Runs a passkey ceremony: start (Server Action) → browser prompt → finish (Server Action).
 * Accounts bound to an identity provider are sent there instead (single sign-on).
 */
export function PasskeyForm({
  mode,
  start,
  finish,
  submit,
  children,
  className,
  wide,
  onDone,
}: {
  mode: "create" | "get"
  start: (formData: FormData) => Promise<Started>
  finish: (ceremonyId: string, credential: unknown) => Promise<FormState>
  submit: React.ReactNode
  children?: React.ReactNode
  className?: string
  /** A full-width submit button (sign-in pages). */
  wide?: boolean
  /** After a successful finish that does not navigate away (adding a passkey). */
  onDone?: (form: HTMLFormElement) => void
}) {
  const { t } = useI18n()
  const [error, setError] = React.useState<string>()
  // A started ceremony whose browser prompt failed: tried again straight from a click.
  const [retry, setRetry] = React.useState<Ceremony>()
  const [pending, startTransition] = React.useTransition()
  const form = React.useRef<HTMLFormElement>(null)

  /** Browser prompt and finish; the prompt must open while the click still counts (Safari). */
  async function prompt(ceremony: Ceremony) {
    let credential: unknown
    try {
      credential =
        mode === "create"
          ? await createPasskey(ceremony.options)
          : await getPasskey(ceremony.options)
    } catch (e) {
      const name = e instanceof DOMException ? e.name : ""
      if (name === "SecurityError") setError(t("auth.ceremonyWrongOrigin"))
      else if (name === "InvalidStateError") setError(t("auth.passkeyExists"))
      else {
        setError(t("auth.ceremonyCancelled"))
        setRetry(ceremony)
      }
      return
    }
    setRetry(undefined)
    const result = await finish(ceremony.ceremony_id, credential)
    if (result?.error) setError(result.error)
    else if (form.current) onDone?.(form.current)
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError(undefined)
    setRetry(undefined)
    startTransition(async () => {
      const started = await start(formData)
      if (!started.ok) {
        setError(started.error)
        return
      }
      if ("redirect" in started) {
        window.location.assign(started.redirect)
        return
      }
      if (!passkeysSupported()) {
        setError(t("auth.noPasskeySupport"))
        return
      }
      await prompt(started.ceremony)
    })
  }

  function onRetry() {
    if (!retry) return
    setError(undefined)
    // No server round trip first: the prompt opens within this click.
    startTransition(() => prompt(retry))
  }

  return (
    <form
      ref={form}
      onSubmit={onSubmit}
      className={cn("flex flex-col gap-4", className)}
    >
      {children}
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertCircleIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className={cn("flex flex-col gap-2", !wide && "sm:flex-row")}>
        <Button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className={wide ? "w-full" : undefined}
        >
          {pending && <Spinner data-icon="inline-start" />}
          {submit}
        </Button>
        {retry && (
          <Button
            type="button"
            variant="outline"
            onClick={onRetry}
            disabled={pending}
            className={wide ? "w-full" : undefined}
          >
            {t("auth.ceremonyRetry")}
          </Button>
        )}
      </div>
    </form>
  )
}
