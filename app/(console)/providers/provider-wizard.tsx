"use client"

import { AlertCircleIcon, InfoIcon, RefreshCwIcon } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import {
  type Action,
  ActionForm,
  SubmitButton,
} from "@/components/page/action-form"
import { Stepper } from "@/components/page/stepper"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useI18n } from "@/lib/i18n/client"
import { cn } from "@/lib/utils"

import { loadProviderCatalog } from "./actions"
import { FIELDS, PROVIDERS, initialSettings, providerOf } from "./catalog"
import type {
  InfrastructureProvider,
  PlatformSecret,
  ProviderCatalog,
  ProviderKind,
} from "./types"

type Step = "provider" | "credentials" | "settings" | "review"

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

/** An (i) next to a label with the explanation as a tooltip. */
function InfoHint({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={text}
            className="inline-flex rounded-full text-muted-foreground hover:text-foreground"
          />
        }
      >
        <InfoIcon className="size-3.5" aria-hidden />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{text}</TooltipContent>
    </Tooltip>
  )
}

/**
 * The provider setup as a wizard page: type and name → credential secret (not for Docker) →
 * settings (guided fields with choices loaded from the provider, or JSON) → review. Every step
 * stays mounted so all fields submit together.
 */
export function ProviderWizard({
  action,
  secrets,
  provider,
}: {
  action: Action
  secrets: PlatformSecret[]
  provider?: InfrastructureProvider
}) {
  const { t } = useI18n()
  const start = provider?.kind ?? "hetzner_cloud"
  const [kind, setKind] = React.useState<ProviderKind>(start)
  const [guided, setGuided] = React.useState<Record<string, unknown>>(
    provider?.settings ?? initialSettings(start)
  )
  const [json, setJson] = React.useState(
    JSON.stringify(provider?.settings ?? initialSettings(start), null, 2)
  )
  const [mode, setMode] = React.useState<"guided" | "json">(() =>
    provider &&
    Object.keys(provider.settings).some(
      (key) => !FIELDS[provider.kind].some((f) => f.key === key)
    )
      ? "json"
      : "guided"
  )
  const [jsonError, setJsonError] = React.useState(false)
  const [secretId, setSecretId] = React.useState(
    provider?.credentials_secret_id ?? ""
  )
  const [catalog, setCatalog] = React.useState<ProviderCatalog | null>(null)
  const [catalogError, setCatalogError] = React.useState("")
  const [catalogLoading, startCatalog] = React.useTransition()
  const [step, setStep] = React.useState<Step>("provider")
  const [name, setName] = React.useState(provider?.name ?? "")
  const [stepError, setStepError] = React.useState("")
  const needsSecret = kind !== "docker"
  const steps: { id: Step; label: string }[] = [
    { id: "provider", label: t("providers.stepProvider") },
    ...(needsSecret
      ? [{ id: "credentials" as const, label: t("providers.stepCredentials") }]
      : []),
    { id: "settings", label: t("providers.stepSettings") },
    { id: "review", label: t("providers.stepReview") },
  ]
  const index = Math.max(
    0,
    steps.findIndex((s) => s.id === step)
  )
  const active = steps[index].id

  function goTo(next: Step) {
    setStep(next)
    setStepError("")
  }

  function nextStep() {
    if (active === "provider" && !name.trim()) {
      setStepError(t("providers.nameRequired"))
      return
    }
    if (active === "credentials" && needsSecret && !secretId) {
      setStepError(t("providers.noSecret"))
      return
    }
    if (active === "settings" && mode === "json") {
      try {
        if (!isObject(JSON.parse(json))) throw new Error("invalid settings")
      } catch {
        setJsonError(true)
        setStepError(t("providers.settingsInvalid"))
        return
      }
    }
    goTo(steps[Math.min(index + 1, steps.length - 1)].id)
  }

  function selectKind(next: ProviderKind) {
    if (next === kind) return
    setKind(next)
    if (next === "docker") {
      setSecretId("")
      if (step === "credentials") setStep("provider")
    }
    const settings = initialSettings(next)
    setGuided(settings)
    setJson(JSON.stringify(settings, null, 2))
    setMode("guided")
    setJsonError(false)
    setCatalog(null)
    setCatalogError("")
    setStepError("")
  }

  function updateField(key: string, value: string) {
    setGuided((current) => {
      const next = { ...current }
      if (value) next[key] = value
      else delete next[key]
      return next
    })
    if (key === "endpoint") setCatalog(null)
  }

  function requestCatalog() {
    let settings = guided
    if (mode === "json") {
      try {
        const parsed: unknown = JSON.parse(json)
        if (!isObject(parsed)) throw new Error("invalid settings")
        settings = parsed
      } catch {
        setJsonError(true)
        return
      }
    }
    setCatalogError("")
    startCatalog(async () => {
      const result = await loadProviderCatalog(kind, settings, secretId)
      setCatalog(result.catalog ?? null)
      setCatalogError(result.error ?? "")
    })
  }

  function selectMode(next: "guided" | "json") {
    if (next === mode) return
    if (next === "json") {
      setJson(JSON.stringify(guided, null, 2))
    } else {
      try {
        const parsed: unknown = JSON.parse(json)
        if (!isObject(parsed)) throw new Error("settings must be an object")
        setGuided(parsed)
      } catch {
        setJsonError(true)
        return
      }
    }
    setJsonError(false)
    setMode(next)
  }

  const secretName = secrets.find((s) => s.id === secretId)?.name

  return (
    <ActionForm action={action} submit="" hideSubmit className="gap-8">
      <Stepper
        steps={steps.map((s) => s.label)}
        current={index}
        label={t("providers.setupSteps")}
      />
      <Card>
        <CardHeader>
          <CardTitle>{steps[index].label}</CardTitle>
          <CardDescription>
            {t(
              active === "provider"
                ? "providers.createHint"
                : active === "credentials"
                  ? "providers.secretHint"
                  : active === "settings"
                    ? "providers.settingsHint"
                    : "providers.reviewHint"
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div
            className={active === "provider" ? "flex flex-col gap-6" : "hidden"}
          >
            <Field>
              <FieldLabel htmlFor="name">{t("providers.name")}</FieldLabel>
              <Input
                id="name"
                name="name"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="max-w-md"
              />
            </Field>
            <FieldSet>
              <FieldLegend variant="label">{t("providers.kind")}</FieldLegend>
              <input type="hidden" name="kind" value={kind} />
              <RadioGroup
                value={kind}
                onValueChange={(value) => selectKind(value as ProviderKind)}
                className="grid gap-3 sm:grid-cols-3"
              >
                {PROVIDERS.map((item) => {
                  const id = `provider-${provider?.id ?? "new"}-${item.kind}`
                  return (
                    <label
                      key={item.kind}
                      htmlFor={id}
                      className={cn(
                        "flex cursor-pointer flex-col gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/40",
                        kind === item.kind &&
                          "border-foreground ring-1 ring-foreground"
                      )}
                    >
                      <span className="flex items-start justify-between gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element -- local provider mark */}
                        <img
                          src={item.logo}
                          alt=""
                          width={28}
                          height={28}
                          className="size-7 object-contain"
                        />
                        <RadioGroupItem
                          id={id}
                          value={item.kind}
                          aria-label={t(item.label)}
                        />
                      </span>
                      <span className="text-sm font-medium">
                        {t(item.label)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t(item.status)}
                      </span>
                    </label>
                  )
                })}
              </RadioGroup>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {t("providers.runtimeLabel")}
                <InfoHint text={t("providers.runtimeHint")} />
              </span>
            </FieldSet>
          </div>

          {needsSecret ? (
            <div
              className={
                active === "credentials" ? "flex flex-col gap-4" : "hidden"
              }
            >
              {secrets.length === 0 ? (
                <Alert>
                  <InfoIcon />
                  <AlertDescription className="flex flex-col items-start gap-3">
                    {t("providers.secretUnavailable")}
                    <Button
                      size="sm"
                      nativeButton={false}
                      render={<Link href="/secrets" />}
                    >
                      {t("providers.openSecrets")}
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : (
                <Field className="max-w-md">
                  <FieldLabel
                    htmlFor="credentials_secret_id"
                    className="flex items-center gap-1.5"
                  >
                    {t("providers.secret")}
                    <InfoHint
                      text={t(
                        kind === "proxmox"
                          ? "providers.help.proxmoxSecret"
                          : "providers.help.hetznerSecret"
                      )}
                    />
                  </FieldLabel>
                  <NativeSelect
                    id="credentials_secret_id"
                    name="credentials_secret_id"
                    required
                    value={secretId}
                    className="w-full"
                    onChange={(e) => {
                      setSecretId(e.target.value)
                      setCatalog(null)
                    }}
                  >
                    <NativeSelectOption value="" disabled>
                      {t("providers.noSecret")}
                    </NativeSelectOption>
                    {secrets.map((s) => (
                      <NativeSelectOption key={s.id} value={s.id}>
                        {s.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <FieldDescription>
                    {t("providers.secretHint")}
                  </FieldDescription>
                </Field>
              )}
            </div>
          ) : (
            <input type="hidden" name="credentials_secret_id" value="" />
          )}

          <div
            className={active === "settings" ? "flex flex-col gap-4" : "hidden"}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs
                value={mode}
                onValueChange={(v) => selectMode(v as "guided" | "json")}
              >
                <TabsList aria-label={t("providers.settingsMode")}>
                  <TabsTrigger value="guided">
                    {t("providers.guided")}
                  </TabsTrigger>
                  <TabsTrigger value="json">{t("providers.json")}</TabsTrigger>
                </TabsList>
              </Tabs>
              {kind !== "docker" && (
                <span className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={catalogLoading || !secretId}
                    onClick={requestCatalog}
                  >
                    {catalogLoading ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <RefreshCwIcon data-icon="inline-start" />
                    )}
                    {catalogLoading
                      ? t("providers.loadingOptions")
                      : t("providers.loadOptions")}
                  </Button>
                  <InfoHint text={t("providers.catalogHint")} />
                </span>
              )}
            </div>
            {catalogError && (
              <Alert variant="destructive">
                <AlertCircleIcon />
                <AlertDescription>{catalogError}</AlertDescription>
              </Alert>
            )}
            {mode === "guided" ? (
              <>
                <input
                  type="hidden"
                  name="settings"
                  value={JSON.stringify(guided)}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  {FIELDS[kind].map((field) => {
                    const choices = field.options
                      ? catalog?.[field.options]
                      : undefined
                    const value = String(guided[field.key] ?? "")
                    const id = `guided_${field.key}`
                    const label = (
                      <FieldLabel
                        htmlFor={id}
                        className="flex items-center gap-1.5"
                      >
                        {t(field.label)}
                        <InfoHint text={t(field.help)} />
                      </FieldLabel>
                    )
                    return (
                      <Field key={field.key}>
                        {label}
                        {choices?.length ? (
                          <NativeSelect
                            id={id}
                            value={value}
                            className="w-full"
                            onChange={(e) =>
                              updateField(field.key, e.target.value)
                            }
                          >
                            <NativeSelectOption value="">
                              {t("providers.chooseOption")}
                            </NativeSelectOption>
                            {value &&
                              !choices.some((o) => o.value === value) && (
                                <NativeSelectOption value={value}>
                                  {value}
                                </NativeSelectOption>
                              )}
                            {choices.map((o) => (
                              <NativeSelectOption key={o.value} value={o.value}>
                                {o.label}
                              </NativeSelectOption>
                            ))}
                          </NativeSelect>
                        ) : (
                          <Input
                            id={id}
                            placeholder={field.placeholder}
                            value={value}
                            onChange={(e) =>
                              updateField(field.key, e.target.value)
                            }
                          />
                        )}
                      </Field>
                    )
                  })}
                </div>
              </>
            ) : (
              <Field>
                <FieldLabel htmlFor="settings">
                  {t("providers.settings")}
                </FieldLabel>
                <Textarea
                  id="settings"
                  name="settings"
                  required
                  rows={8}
                  spellCheck={false}
                  className="font-mono text-xs"
                  value={json}
                  aria-invalid={jsonError}
                  onChange={(e) => {
                    setJson(e.target.value)
                    setJsonError(false)
                    setCatalog(null)
                  }}
                />
              </Field>
            )}
            {jsonError && (
              <p role="alert" className="text-sm text-destructive">
                {t("providers.settingsInvalid")}
              </p>
            )}
          </div>

          {active === "review" && (
            <dl className="grid gap-4 text-sm sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">{t("providers.name")}</dt>
                <dd className="font-medium">{name}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">{t("providers.kind")}</dt>
                <dd className="font-medium">{t(providerOf(kind).label)}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">
                  {t("providers.secret")}
                </dt>
                <dd className="font-medium">
                  {needsSecret ? secretName : t("providers.dockerNoSecret")}
                </dd>
              </div>
            </dl>
          )}

          {stepError && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{stepError}</AlertDescription>
            </Alert>
          )}
        </CardContent>
        <CardFooter className="justify-between gap-3 border-t bg-muted/30">
          {index > 0 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => goTo(steps[index - 1].id)}
            >
              {t("providers.back")}
            </Button>
          ) : (
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href="/providers" />}
            >
              {t("common.cancel")}
            </Button>
          )}
          {index < steps.length - 1 ? (
            <Button type="button" onClick={nextStep}>
              {t("providers.next")}
            </Button>
          ) : (
            <SubmitButton>{t("common.save")}</SubmitButton>
          )}
        </CardFooter>
      </Card>
    </ActionForm>
  )
}
