"use client"

import { AlertCircleIcon, GitBranchIcon } from "lucide-react"
import * as React from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

import { githubManifest } from "./actions"

/**
 * "Create on GitHub": fetches opngw's app manifest on click and posts it to github.com (GitHub's
 * manifest flow is a plain form post; the CSP allows form-action to github.com).
 */
export function CreateAppButton({ label }: { label: string }) {
  const form = React.useRef<HTMLFormElement>(null)
  const manifest = React.useRef<HTMLInputElement>(null)
  const [error, setError] = React.useState<string>()
  const [pending, start] = React.useTransition()
  return (
    <div className="flex flex-col items-end gap-3">
      <form ref={form} method="post">
        <input ref={manifest} type="hidden" name="manifest" />
      </form>
      <Button
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(undefined)
            const result = await githubManifest()
            if ("error" in result) {
              setError(result.error)
              return
            }
            if (!form.current || !manifest.current) return
            form.current.action = result.url
            manifest.current.value = result.manifest
            form.current.submit()
          })
        }
      >
        {pending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <GitBranchIcon data-icon="inline-start" />
        )}
        {label}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
