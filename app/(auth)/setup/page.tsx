import type { Metadata } from "next"
import { TextField } from "@/components/field"
import { redirect } from "next/navigation"

import { OpngwLogo } from "@/components/brand-mark"
import { PasskeyForm } from "@/components/passkey-form"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import { control } from "@/lib/control"
import { getT } from "@/lib/i18n/server"

import { setupFinish, setupStart } from "../actions"

export const metadata: Metadata = { title: "Setup" }

export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const t = await getT()
  const { token: tokenParam } = await searchParams
  const token = typeof tokenParam === "string" ? tokenParam : undefined
  const setup = await control<{ required: boolean }>("/setup")
  if (!setup.required) redirect("/login")
  const fields = [
    {
      name: "token",
      label: t("setup.token"),
      type: "password",
      autoComplete: "off",
    },
    {
      name: "email",
      label: t("common.email"),
      type: "email",
      autoComplete: "username",
    },
    {
      name: "display_name",
      label: t("setup.displayName"),
      type: "text",
      autoComplete: "name",
    },
    {
      name: "organization_name",
      label: t("setup.organization"),
      type: "text",
      autoComplete: "organization",
    },
  ]
  return (
    <Card className="gap-0 rounded-none bg-transparent py-0 ring-0 [--card-spacing:--spacing(7)] sm:[--card-spacing:--spacing(9)] [&_form]:gap-3">
      <CardHeader className="justify-items-start gap-0 pt-7 text-left sm:pt-8">
        <h1 className="sr-only">{t("setup.title")}</h1>
        <OpngwLogo size="md" className="mb-5" />
        <CardDescription className="text-sm leading-relaxed">
          {t("setup.hint")}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5 pb-7 sm:pb-8">
        <PasskeyForm
          mode="create"
          start={setupStart}
          finish={setupFinish}
          submit={t("setup.submit")}
        >
          {fields.map((f) => (
            <TextField
              key={f.name}
              name={f.name}
              label={f.label}
              type={f.type}
              autoComplete={f.autoComplete}
              defaultValue={f.name === "token" ? token : undefined}
              required
            />
          ))}
        </PasskeyForm>
      </CardContent>
    </Card>
  )
}
