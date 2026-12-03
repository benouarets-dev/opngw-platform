import { KeyRoundIcon } from "lucide-react"
import type { Metadata } from "next"

import { CheckboxField, TextField } from "@/components/field"
import { PasskeyForm } from "@/components/passkey-form"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getT } from "@/lib/i18n/server"

import { loginFinish, loginStartFallback } from "../../actions"

export const metadata: Metadata = { title: "Sign in with a passkey" }

/** Break-glass sign-in for platform admins bound to the platform IdP. */
export default async function PasskeyFallbackPage() {
  const t = await getT()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-center gap-2">
          <KeyRoundIcon
            className="size-6 shrink-0 text-muted-foreground"
            aria-hidden
          />
          {t("sso.fallbackTitle")}
        </CardTitle>
        <CardDescription>{t("sso.fallbackHint")}</CardDescription>
      </CardHeader>
      <CardContent>
        <PasskeyForm
          mode="get"
          start={loginStartFallback}
          finish={loginFinish.bind(null, null)}
          submit={t("auth.continue")}
        >
          <TextField
            name="email"
            type="email"
            label={t("common.email")}
            autoComplete="username webauthn"
            required
            autoFocus
          />
          <CheckboxField name="stay_signed_in" label={t("auth.staySignedIn")} />
        </PasskeyForm>
      </CardContent>
    </Card>
  )
}
