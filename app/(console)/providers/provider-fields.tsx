"use client"

import * as React from "react"
import Link from "next/link"
import { InfoIcon, RefreshCwIcon } from "lucide-react"

import { SubmitButton } from "@/components/action-form"
import { useCreateDialogSteps } from "@/components/create-dialog"
import { SelectField, TextAreaField, TextField } from "@/components/field"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useI18n } from "@/lib/i18n/client"
import type { MessageKey } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { loadProviderCatalog } from "./actions"

export type ProviderKind = "proxmox" | "hetzner_cloud" | "docker"

export interface InfrastructureProvider {
  id: string
  name: string
  kind: ProviderKind
  settings: Record<string, unknown>
  has_credentials: boolean
  credentials_secret_id: string | null
  created_at: string
  updated_at: string
}

export interface PlatformSecret {
  id: string
  name: string
  description: string
  has_value: boolean
}

export interface ProviderCatalog {
  locations: { value: string; label: string }[]
  server_types: { value: string; label: string }[]
  images: { value: string; label: string }[]
  networks: { value: string; label: string }[]
  nodes: { value: string; label: string }[]
  storages: { value: string; label: string }[]
}

const PROVIDERS: {
  kind: ProviderKind
  label: MessageKey
  status: MessageKey
  logo: string
}[] = [
  {
    kind: "hetzner_cloud",
    label: "providers.hetzner",
    status: "providers.statusAdapter",
    logo: "/providers/hetzner.svg",
  },
  {
    kind: "docker",
    label: "providers.docker",
    status: "providers.statusPlanned",
    logo: "/providers/docker.svg",
  },
  {
    kind: "proxmox",
    label: "providers.proxmox",
    status: "providers.statusDeferred",
    logo: "/providers/proxmox.svg",
  },
]

const FIELDS: Record<
  ProviderKind,
  {
    key: string
    label: MessageKey
    help: MessageKey
    placeholder?: string
    options?: keyof ProviderCatalog
  }[]
> = {
  hetzner_cloud: [
    {
      key: "location",
      label: "providers.field.location",
      help: "providers.help.location",
      placeholder: "fsn1",
      options: "locations",
    },
    {
      key: "server_type",
      label: "providers.field.serverType",
      help: "providers.help.serverType",
      placeholder: "cx23",
      options: "server_types",
    },
    {
      key: "image",
      label: "providers.field.image",
      help: "providers.help.image",
      placeholder: "ubuntu-24.04",
      options: "images",
    },
    {
      key: "network_id",
      label: "providers.field.networkId",
      help: "providers.help.networkId",
      options: "networks",
    },
  ],
  docker: [
    {
      key: "socket_path",
      label: "providers.field.socketPath",
      help: "providers.help.socketPath",
      placeholder: "/var/run/docker.sock",
    },
    {
      key: "network",
      label: "providers.field.network",
      help: "providers.help.network",
    },
  ],
  proxmox: [
    {
      key: "endpoint",
      label: "providers.field.endpoint",
      help: "providers.help.endpoint",
      placeholder: "https://pve.example:8006",
    },
    {
      key: "node",
      label: "providers.field.node",
      help: "providers.help.node",
      options: "nodes",
    },
    {
      key: "storage",
      label: "providers.field.storage",
      help: "providers.help.storage",
      options: "storages",
    },
  ],
}

function initialSettings(kind: ProviderKind) {
  return kind === "docker" ? { socket_path: "/var/run/docker.sock" } : {}
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function InfoHint({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={text}
            className="inline-flex rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
          >
            <InfoIcon className="size-3.5" aria-hidden="true" />
          </button>
        }
      />
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  )
}

export function ProviderFields({
  secrets,
  provider,
}: {
  secrets: PlatformSecret[]
  provider?: InfrastructureProvider
}) {
  const { t } = useI18n()
  const [kind, setKind] = React.useState<ProviderKind>(
    provider?.kind ?? "hetzner_cloud"
  )
  const [guided, setGuided] = React.useState<Record<string, unknown>>(
    provider?.settings ?? initialSettings("hetzner_cloud")
  )
  const [json, setJson] = React.useState(
    JSON.stringify(
      provider?.settings ?? initialSettings("hetzner_cloud"),
      null,
      2
    )
  )
  const [mode, setMode] = React.useState<"guided" | "json">(() => {
    if (!provider) return "guided"
    return Object.keys(provider.settings).some(
      (key) => !FIELDS[provider.kind].some((field) => field.key === key)
    )
      ? "json"
      : "guided"
  })
  const [jsonError, setJsonError] = React.useState(false)
  const [secretId, setSecretId] = React.useState(
    provider?.credentials_secret_id ?? ""
  )
  const [catalog, setCatalog] = React.useState<ProviderCatalog | null>(null)
  const [catalogError, setCatalogError] = React.useState("")
  const [catalogLoading, startCatalogTransition] = React.useTransition()
  const [stepId, setStepId] = React.useState<
    "provider" | "credentials" | "settings" | "review"
  >("provider")
  const [name, setName] = React.useState(provider?.name ?? "")
  const [stepError, setStepError] = React.useState("")
  const needsSecret = kind !== "docker"
  const steps = React.useMemo(
    () =>
      needsSecret
        ? ([
            { id: "provider", label: t("providers.stepProvider") },
            { id: "credentials", label: t("providers.stepCredentials") },
            { id: "settings", label: t("providers.stepSettings") },
            { id: "review", label: t("providers.stepReview") },
          ] as const)
        : ([
            { id: "provider", label: t("providers.stepProvider") },
            { id: "settings", label: t("providers.stepSettings") },
            { id: "review", label: t("providers.stepReview") },
          ] as const),
    [needsSecret, t]
  )
  const stepIndex = Math.max(
    0,
    steps.findIndex((item) => item.id === stepId)
  )
  const activeStep = steps[stepIndex]?.id ?? "provider"

  const tocSteps = React.useMemo(
    () =>
      steps.map((item, index) => ({
        value: item.id,
        label: item.label,
        active: item.id === activeStep,
        disabled: index > stepIndex,
        onSelect: () => {
          setStepId(item.id)
          setStepError("")
        },
      })),
    [steps, activeStep, stepIndex]
  )
  useCreateDialogSteps(tocSteps)

  function nextStep() {
    if (activeStep === "provider" && !name.trim()) {
      setStepError(t("providers.nameRequired"))
      return
    }
    if (activeStep === "credentials" && needsSecret && !secretId) {
      setStepError(t("providers.noSecret"))
      return
    }
    if (activeStep === "settings" && mode === "json") {
      try {
        if (!isObject(JSON.parse(json))) throw new Error("invalid settings")
      } catch {
        setJsonError(true)
        setStepError(t("providers.settingsInvalid"))
        return
      }
    }
    setStepError("")
    const next = steps[Math.min(stepIndex + 1, steps.length - 1)]
    if (next) setStepId(next.id)
  }

  function selectKind(next: ProviderKind) {
    if (next === kind) return
    setKind(next)
    if (next === "docker") {
      setSecretId("")
      if (stepId === "credentials") setStepId("provider")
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
    startCatalogTransition(async () => {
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

  return (
    <>
      <nav aria-label={t("providers.setupSteps")} className="lg:hidden">
        <ol
          className={cn(
            "grid gap-2",
            steps.length === 3 ? "grid-cols-3" : "grid-cols-4"
          )}
        >
          {steps.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                disabled={index > stepIndex}
                aria-current={item.id === activeStep ? "step" : undefined}
                onClick={() => {
                  setStepId(item.id)
                  setStepError("")
                }}
                className={cn(
                  "flex w-full flex-col gap-1 border-t-2 pt-2 text-left text-xs",
                  item.id === activeStep
                    ? "border-primary font-semibold text-foreground"
                    : "border-border text-muted-foreground",
                  index > stepIndex && "cursor-default opacity-60"
                )}
              >
                <span>{index + 1}</span>
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div
        className={activeStep === "provider" ? "flex flex-col gap-5" : "hidden"}
      >
        <TextField
          name="name"
          label={t("providers.name")}
          required
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">
            {t("providers.kind")}
          </legend>
          <input type="hidden" name="kind" value={kind} />
          <RadioGroup
            value={kind}
            onValueChange={(value) => selectKind(value as ProviderKind)}
            className="grid gap-3 sm:grid-cols-3"
          >
            {PROVIDERS.map((item) => (
              <label
                key={item.kind}
                htmlFor={`provider-${provider?.id ?? "new"}-${item.kind}`}
                onClick={() => selectKind(item.kind)}
                className={cn(
                  "flex cursor-pointer flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40",
                  kind === item.kind
                    ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                    : "border-border"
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
                    id={`provider-${provider?.id ?? "new"}-${item.kind}`}
                    value={item.kind}
                    aria-label={t(item.label)}
                  />
                </span>
                <span className="text-sm font-medium">{t(item.label)}</span>
                <span className="text-xs text-muted-foreground">
                  {t(item.status)}
                </span>
              </label>
            ))}
          </RadioGroup>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {t("providers.runtimeLabel")}
            <InfoHint text={t("providers.runtimeHint")} />
          </span>
        </fieldset>
      </div>
      <div
        className={activeStep === "settings" ? "flex flex-col gap-3" : "hidden"}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">{t("providers.settings")}</span>
          <span
            className="flex gap-1"
            role="group"
            aria-label={t("providers.settingsMode")}
          >
            <Button
              type="button"
              size="sm"
              variant={mode === "guided" ? "secondary" : "ghost"}
              aria-pressed={mode === "guided"}
              onClick={() => selectMode("guided")}
            >
              {t("providers.guided")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "json" ? "secondary" : "ghost"}
              aria-pressed={mode === "json"}
              onClick={() => selectMode("json")}
            >
              JSON
            </Button>
          </span>
        </div>
        {kind !== "docker" && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={catalogLoading || !secretId}
              onClick={requestCatalog}
            >
              <RefreshCwIcon className="size-4" aria-hidden="true" />
              {catalogLoading
                ? t("providers.loadingOptions")
                : t("providers.loadOptions")}
            </Button>
            <InfoHint text={t("providers.catalogHint")} />
          </div>
        )}
        {catalogError && (
          <p role="alert" className="text-sm text-destructive">
            {catalogError}
          </p>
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
                const info = <InfoHint text={t(field.help)} />
                return choices?.length ? (
                  <SelectField
                    key={field.key}
                    name={`guided_${field.key}`}
                    label={t(field.label)}
                    info={info}
                    value={value}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                  >
                    <option value="">{t("providers.chooseOption")}</option>
                    {value &&
                      !choices.some((option) => option.value === value) && (
                        <option value={value}>{value}</option>
                      )}
                    {choices.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SelectField>
                ) : (
                  <TextField
                    key={field.key}
                    name={`guided_${field.key}`}
                    label={t(field.label)}
                    info={info}
                    placeholder={field.placeholder}
                    value={value}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                  />
                )
              })}
            </div>
          </>
        ) : (
          <TextAreaField
            name="settings"
            label={t("providers.settings")}
            hint={t("providers.settingsHint")}
            required
            rows={8}
            spellCheck={false}
            className="font-mono text-xs"
            value={json}
            aria-invalid={jsonError}
            onChange={(event) => {
              setJson(event.target.value)
              setJsonError(false)
              setCatalog(null)
            }}
          />
        )}
        {jsonError && (
          <p role="alert" className="text-sm text-destructive">
            {t("providers.settingsInvalid")}
          </p>
        )}
        {mode === "guided" && (
          <p className="text-xs text-muted-foreground">
            {t("providers.settingsHint")}
          </p>
        )}
      </div>
      {needsSecret ? (
        <div
          className={
            activeStep === "credentials" ? "flex flex-col gap-4" : "hidden"
          }
        >
          {secrets.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-lg border bg-muted/30 p-4 text-sm">
              <p className="text-muted-foreground">
                {t("providers.secretUnavailable")}
              </p>
              <Link
                href="/secrets"
                className="inline-flex min-h-9 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
              >
                {t("providers.openSecrets")}
              </Link>
            </div>
          ) : (
            <SelectField
              name="credentials_secret_id"
              label={t("providers.secret")}
              info={
                <InfoHint
                  text={t(
                    kind === "proxmox"
                      ? "providers.help.proxmoxSecret"
                      : "providers.help.hetznerSecret"
                  )}
                />
              }
              hint={t("providers.secretHint")}
              required
              value={secretId}
              onChange={(event) => {
                setSecretId(event.target.value)
                setCatalog(null)
              }}
            >
              <option value="" disabled>
                {t("providers.noSecret")}
              </option>
              {secrets.map((secret) => (
                <option key={secret.id} value={secret.id}>
                  {secret.name}
                </option>
              ))}
            </SelectField>
          )}
        </div>
      ) : (
        <input type="hidden" name="credentials_secret_id" value="" />
      )}
      {activeStep === "review" && (
        <div className="rounded-lg border bg-muted/30 p-4 text-sm">
          <p className="font-medium">{name}</p>
          <p className="mt-1 text-muted-foreground">
            {t(PROVIDERS.find((item) => item.kind === kind)!.label)} ·{" "}
            {needsSecret
              ? secrets.find((secret) => secret.id === secretId)?.name
              : t("providers.dockerNoSecret")}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            {t("providers.reviewHint")}
          </p>
        </div>
      )}
      {stepError && (
        <p role="alert" className="text-sm text-destructive">
          {stepError}
        </p>
      )}
      <div className="flex justify-between gap-3 border-t pt-4">
        {stepIndex > 0 ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const prev = steps[stepIndex - 1]
              if (prev) setStepId(prev.id)
              setStepError("")
            }}
          >
            {t("providers.back")}
          </Button>
        ) : (
          <span />
        )}
        {stepIndex < steps.length - 1 ? (
          <Button type="button" onClick={nextStep}>
            {t("providers.next")}
          </Button>
        ) : (
          <SubmitButton>{t("common.save")}</SubmitButton>
        )}
      </div>
    </>
  )
}
