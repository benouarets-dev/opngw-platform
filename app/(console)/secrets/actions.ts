"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import { getMe } from "@/lib/session"
import type { FormState } from "@/lib/types"

function value(formData: FormData, name: string) {
  return String(formData.get(name) ?? "")
}

async function requirePlatformAdmin(): Promise<FormState | undefined> {
  try {
    const me = await getMe()
    if (!me.user.platform_admin)
      return { error: "Platform administrator access required." }
  } catch (error) {
    return { error: errorMessage(error) }
  }
}

export async function createSecret(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const denied = await requirePlatformAdmin()
  if (denied) return denied
  try {
    await control("/platform/secrets", {
      method: "POST",
      body: {
        name: value(formData, "name").trim(),
        description: value(formData, "description").trim(),
        value: value(formData, "value"),
      },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/secrets")
  return { ok: true }
}

export async function replaceSecret(
  id: string,
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const denied = await requirePlatformAdmin()
  if (denied) return denied
  try {
    await control(`/platform/secrets/${id}`, {
      method: "PUT",
      body: { value: value(formData, "value") },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/secrets")
  return { ok: true }
}

export async function deleteSecret(
  id: string,
  _state: FormState
): Promise<FormState> {
  const denied = await requirePlatformAdmin()
  if (denied) return denied
  try {
    await control(`/platform/secrets/${id}`, { method: "DELETE" })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/secrets")
  return { ok: true }
}
