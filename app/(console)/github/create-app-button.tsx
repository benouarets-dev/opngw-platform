"use client"

import { AlertCircleIcon, GitBranchIcon } from "lucide-react"
import * as React from "react"

import { TextField } from "@/components/page/fields"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useI18n } from "@/lib/i18n/client"

import { githubManifest } from "./actions"

/** A GitHub login: letters, digits and single hyphens, neither first nor last, at most 39. */
const LOGIN = "[A-Za-z0-9](?:-?[A-Za-z0-9]){0,38}"

/**
 * "Create on GitHub" (ADR-0084): asks for the GitHub organization that will own the app, fetches
 * opngw's manifest for it and posts it to that organization's "new app" page (GitHub's manifest
 * flow is a plain form post; the CSP allows form-action to github.com).
 */
export function CreateAppButton() {
  const { t } = useI18n()
  const post = React.useRef<HTMLFormElement>(null)
  const manifest = React.useRef<HTMLInputElement>(null)
  const [error, setError] = React.useState<string>()
  const [pending, start] = React.useTransition()
  return (
    <div className="flex flex-col gap-4">
      <form ref={post} method="post" hidden>
        <input ref={manifest} type="hidden" name="manifest" />
      </form>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          const organization = String(
            new FormData(event.currentTarget).get("organization") ?? ""
          ).trim()
          start(async () => {
            setError(undefined)
            const result = await githubManifest(organization)
            if ("error" in result) {
              setError(result.error)
              return
            }
            if (!post.current || !manifest.current) return
            post.current.action = result.url
            manifest.current.value = result.manifest
            post.current.submit()
          })
        }}
      >
        <TextField
          name="organization"
          label={t("github.organization")}
          description={t("github.organizationHint")}
          required
          pattern={LOGIN}
          maxLength={39}
          autoComplete="off"
          spellCheck={false}
          placeholder="acme"
        />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <GitBranchIcon data-icon="inline-start" />
            )}
            {t("github.createButton")}
          </Button>
        </div>
      </form>
      {error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
