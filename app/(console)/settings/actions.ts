"use server"

import { revalidatePath } from "next/cache"

import { signOutEverywhere } from "@/app/actions"
import { control, errorMessage } from "@/lib/control"
import type { Ceremony, FormState } from "@/lib/types"

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim()

async function run(call: () => Promise<unknown>): Promise<FormState> {
  try {
    await call()
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function passkeyStart(formData: FormData) {
  try {
    const ceremony = await control<Ceremony>("/me/passkeys/start", {
      method: "POST",
      body: { name: text(formData, "name") },
    })
    return { ok: true as const, ceremony }
  } catch (error) {
    return { ok: false as const, error: errorMessage(error) }
  }
}

export async function passkeyFinish(ceremonyId: string, credential: unknown) {
  return run(() =>
    control("/me/passkeys/finish", {
      method: "POST",
      body: { ceremony_id: ceremonyId, credential },
    })
  )
}

export async function removePasskey(id: string, _state: FormState) {
  return run(() => control(`/me/passkeys/${id}`, { method: "DELETE" }))
}

export async function generateRecoveryCodes(
  _state: FormState
): Promise<FormState> {
  try {
    const { codes } = await control<{ codes: string[] }>("/me/recovery-codes", {
      method: "POST",
    })
    revalidatePath("/settings")
    return { ok: true, secret: codes.join("\n") }
  } catch (error) {
    return { error: errorMessage(error) }
  }
}

export async function revokeSession(id: string, _state: FormState) {
  return run(() => control(`/account/sessions/${id}`, { method: "DELETE" }))
}

/** Ends every session of the person, this one included, and goes to the sign-in page. */
export async function endAllSessions(): Promise<FormState> {
  await signOutEverywhere()
  return {}
}
