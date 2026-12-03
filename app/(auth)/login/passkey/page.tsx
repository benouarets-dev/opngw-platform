import { KeyRoundIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { AuthHeading } from "@/components/auth/auth-heading"
import { PasskeyForm } from "@/components/auth/passkey-form"
import { CheckboxField, TextField } from "@/components/page/fields"
import { CardContent } from "@/components/ui/card"
import { getT } from "@/lib/i18n/server"

import { loginFinish, loginStartFallback } from "../../actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("sso.fallbackTitle") }
}

/** Break-glass sign-in with a passkey for platform admins whose identity provider is down. */
export default async function PasskeyFallbackPage() {
  const t = await getT()
  return (
    <>
      <AuthHeading
        icon={<KeyRoundIcon />}
        title={t("sso.fallbackTitle")}
        description={t("sso.fallbackHint")}
      />
      <CardContent className="flex flex-col gap-6">
        <PasskeyForm
          mode="get"
          wide
          start={loginStartFallback}
          finish={loginFinish.bind(null, null)}
          submit={
            <>
              <KeyRoundIcon data-icon="inline-start" />
              {t("auth.continue")}
            </>
          }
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
        <p className="text-center text-xs text-muted-foreground">
          <Link
            href="/login"
            className="underline underline-offset-4 hover:text-foreground"
          >
            {t("auth.backToSignIn")}
          </Link>
        </p>
      </CardContent>
    </>
  )
}
