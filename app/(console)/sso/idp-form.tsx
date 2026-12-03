import { DownloadIcon } from "lucide-react"
import Link from "next/link"

import { type Action, ActionForm } from "@/components/page/action-form"
import { CopyValue } from "@/components/page/copy-button"
import {
  CheckboxField,
  TextAreaField,
  TextField,
} from "@/components/page/fields"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getLocale, getT } from "@/lib/i18n/server"
import type { IdpView } from "@/lib/types"

/** Base64 in lines of 64 characters, as in PEM files. */
const lines = (base64: string) => base64.match(/.{1,64}/g)?.join("\n") ?? base64

/**
 * The platform's identity provider (OpenID Connect or SAML 2.0): what it has to know about opngw,
 * and its settings.
 */
export async function IdpForm({
  view,
  save,
  protocol,
  keep,
}: {
  view: IdpView
  save: Action
  /** Protocol chosen on the page; default: the saved one. */
  protocol?: string
  /** Query parameters the protocol switch keeps (the members' page). */
  keep: Record<string, string | undefined>
}) {
  const [t, locale] = await Promise.all([getT(), getLocale()])
  const idp = view.idp
  const active =
    protocol === "saml" || protocol === "oidc"
      ? protocol
      : (idp?.config.protocol ?? "oidc")
  const saml = active === "saml"
  const oidcConfig = idp?.config.protocol === "oidc" ? idp.config : null
  const samlConfig = idp?.config.protocol === "saml" ? idp.config : null
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const href = (p: string) => {
    const query = new URLSearchParams({ protocol: p })
    for (const [k, v] of Object.entries(keep)) if (v) query.set(k, v)
    return `?${query}`
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t("sso.atIdp")}</CardTitle>
          <CardDescription>{t("sso.atIdpHint")}</CardDescription>
          <CardAction>
            <Tabs value={active}>
              <TabsList aria-label={t("sso.protocol")}>
                {(["oidc", "saml"] as const).map((p) => (
                  <TabsTrigger
                    key={p}
                    value={p}
                    nativeButton={false}
                    render={<Link href={href(p)} scroll={false} />}
                  >
                    {t(`sso.protocol.${p}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </CardAction>
        </CardHeader>
        <CardContent>
          {saml ? (
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-1">
                <dt className="text-muted-foreground">
                  {t("sso.entityIdOwn")}
                </dt>
                <dd className="min-w-0">
                  <CopyValue value={view.saml.entity_id} />
                </dd>
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <dt className="text-muted-foreground">{t("sso.acsUrl")}</dt>
                <dd className="min-w-0">
                  <CopyValue value={view.saml.acs_url} />
                </dd>
              </div>
              <div className="sm:col-span-2">
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={
                    <a
                      download="opngw-saml-metadata.xml"
                      href={`data:application/samlmetadata+xml;charset=utf-8,${encodeURIComponent(view.saml.metadata)}`}
                    />
                  }
                >
                  <DownloadIcon data-icon="inline-start" />
                  {t("sso.metadataDownload")}
                </Button>
              </div>
            </dl>
          ) : (
            <dl className="grid gap-1 text-sm">
              <dt className="text-muted-foreground">{t("sso.redirectUri")}</dt>
              <dd className="min-w-0">
                <CopyValue value={view.redirect_uri} />
              </dd>
            </dl>
          )}
        </CardContent>
      </Card>
      <ActionForm
        key={active}
        action={save}
        title={idp ? idp.name : t("sso.connect")}
        description={t(saml ? "sso.samlHint" : "sso.oidcHint")}
        submit={idp ? t("common.save") : t("sso.connect")}
      >
        <input type="hidden" name="protocol" value={active} />
        <TextField
          name="name"
          label={t("common.name")}
          required
          maxLength={64}
          defaultValue={idp?.name ?? ""}
          placeholder="Entra ID"
        />
        {saml ? (
          <>
            <TextAreaField
              name="saml_metadata"
              label={t("sso.metadata")}
              description={
                samlConfig ? t("sso.metadataKept") : t("sso.metadataHint")
              }
              required={!samlConfig}
              rows={6}
              spellCheck={false}
              className="field-sizing-fixed min-w-0 font-mono text-xs break-all"
            />
            {samlConfig && (
              <>
                <TextField
                  name="entity_id"
                  label={t("sso.entityId")}
                  required
                  defaultValue={samlConfig.entity_id}
                />
                <TextField
                  name="sso_url"
                  type="url"
                  label={t("sso.ssoUrl")}
                  required
                  defaultValue={samlConfig.sso_url}
                />
                <TextAreaField
                  name="certificates"
                  label={t("sso.certificates")}
                  description={view.certificates
                    .map(
                      (c) =>
                        `${c.subject} – ${t("sso.validUntil")} ${date.format(new Date(c.not_after))} – SHA-256 ${c.fingerprint.slice(0, 16)}…`
                    )
                    .join("; ")}
                  required
                  rows={4}
                  spellCheck={false}
                  className="field-sizing-fixed min-w-0 font-mono text-xs break-all"
                  defaultValue={samlConfig.certificates.map(lines).join("\n\n")}
                />
              </>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="email_attribute"
                label={t("sso.emailAttribute")}
                description={t("sso.emailAttributeHint")}
                required
                maxLength={256}
                defaultValue={samlConfig?.email_attribute ?? "email"}
              />
              <TextField
                name="name_attribute"
                label={t("sso.nameAttribute")}
                required
                maxLength={256}
                defaultValue={samlConfig?.name_attribute ?? "displayName"}
              />
            </div>
          </>
        ) : (
          <>
            <TextField
              name="issuer"
              type="url"
              label={t("sso.issuer")}
              description={t("sso.issuerHint")}
              required
              defaultValue={oidcConfig?.issuer ?? ""}
              placeholder="https://login.microsoftonline.com/<tenant-id>/v2.0"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="client_id"
                label={t("sso.clientId")}
                required
                defaultValue={oidcConfig?.client_id ?? ""}
              />
              <TextField
                name="client_secret"
                type="password"
                autoComplete="new-password"
                label={t("sso.clientSecret")}
                description={
                  idp?.has_secret
                    ? t("sso.secretKept")
                    : t("sso.secretOptional")
                }
              />
            </div>
            <TextField
              name="scopes"
              label={t("sso.scopes")}
              description={t("sso.scopesHint")}
              defaultValue={
                oidcConfig?.scopes.join(" ") ?? "openid email profile"
              }
            />
          </>
        )}
        <CheckboxField
          name="enforce_new"
          label={t("sso.enforceNew")}
          defaultChecked={idp?.enforce_new ?? false}
        />
      </ActionForm>
    </>
  )
}
