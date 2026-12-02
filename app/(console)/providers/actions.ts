"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import type { FormState } from "@/lib/types"
import type { ProviderCatalog, ProviderKind } from "./provider-fields"

export async function loadProviderCatalog(
  kind: ProviderKind,
  settings: Record<string, unknown>,
  credentialsSecretId: string
): Promise<{ catalog?: ProviderCatalog; error?: string }> {
  if (!credentialsSecretId)
    return { error: (await getT())("providers.noSecret") }
  try {
    const catalog = await control<ProviderCatalog>(
      "/platform/infrastructure/providers/catalog",
      {
        method: "POST",
        body: {
          kind,
          settings,
          credentials_secret_id: credentialsSecretId,
        },
      }
    )
    return { catalog }
  } catch (error) {
    return { error: errorMessage(error) }
  }
}

function value(formData: FormData, name: string) {
  return String(formData.get(name) ?? "")
}

function settings(formData: FormData): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(value(formData, "settings"))
    return parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

async function save(
  id: string | undefined,
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const t = await getT()
  const parsedSettings = settings(formData)
  if (!parsedSettings) return { error: t("providers.settingsInvalid") }

  const secretId = value(formData, "credentials_secret_id").trim()

  try {
    await control(
      id
        ? `/platform/infrastructure/providers/${id}`
        : "/platform/infrastructure/providers",
      {
        method: id ? "PUT" : "POST",
        body: {
          name: value(formData, "name").trim(),
          kind: value(formData, "kind"),
          settings: parsedSettings,
          credentials_secret_id: secretId || null,
        },
      }
    )
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/providers")
  return { ok: true }
}

export async function createProvider(
  state: FormState,
  formData: FormData
): Promise<FormState> {
  return save(undefined, state, formData)
}

export async function updateProvider(
  id: string,
  state: FormState,
  formData: FormData
): Promise<FormState> {
  return save(id, state, formData)
}

export async function deleteProvider(
  id: string,
  _state: FormState
): Promise<FormState> {
  try {
    await control(`/platform/infrastructure/providers/${id}`, {
      method: "DELETE",
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/providers")
  return { ok: true }
}
