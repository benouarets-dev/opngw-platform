"use client"

import { KeyRoundIcon } from "lucide-react"

import { Code } from "@/components/opngw/code"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

/** A secret shown once after it was created (token, key, invitation link). */
export function SecretValue({
  value,
  title = "Secret value",
  description = "Copy it now – it is shown only once.",
}: {
  value: string
  title?: React.ReactNode
  description?: React.ReactNode
}) {
  return (
    <Alert data-slot="secret-value">
      <KeyRoundIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <span>{description}</span>
        <Code value={value} size="sm" wrap className="text-foreground" />
      </AlertDescription>
    </Alert>
  )
}
