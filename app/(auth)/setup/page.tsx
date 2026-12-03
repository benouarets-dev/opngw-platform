import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { PasskeyForm } from "@/components/auth/passkey-form"
import { Logo } from "@/components/brand"
import { TextField } from "@/components/page/fields"
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { control } from "@/lib/control"
import { getT } from "@/lib/i18n/server"

import { setupFinish, setupStart } from "../actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("setup.title") }
}

/** First run: the setup token from opngw-control's log creates the first administrator. */
export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const [t, { token }] = await Promise.all([getT(), searchParams])
  const setup = await control<{ required: boolean }>("/setup")
  if (!setup.required) redirect("/login")
  return (
    <>
      <CardHeader className="gap-2">
        <Logo className="mb-4 h-5.5" />
        <CardTitle>
          <h1 className="text-xl font-semibold tracking-tight">
            {t("setup.title")}
          </h1>
        </CardTitle>
        <CardDescription>{t("setup.hint")}</CardDescription>
      </CardHeader>
      <CardContent>
        <PasskeyForm
          mode="create"
          wide
          start={setupStart}
          finish={setupFinish}
          submit={t("setup.submit")}
        >
          <TextField
            name="token"
            type="password"
            label={t("setup.token")}
            autoComplete="off"
            required
            defaultValue={typeof token === "string" ? token : ""}
          />
          <TextField
            name="email"
            type="email"
            label={t("common.email")}
            autoComplete="username"
            required
          />
          <TextField
            name="display_name"
            label={t("setup.displayName")}
            autoComplete="name"
            required
          />
          <TextField
            name="organization_name"
            label={t("setup.organization")}
            autoComplete="organization"
            required
          />
        </PasskeyForm>
      </CardContent>
    </>
  )
}
