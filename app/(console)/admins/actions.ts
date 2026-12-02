"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import type { FormState } from "@/lib/types"

async function run(call: () => Promise<unknown>): Promise<FormState> {
  try {
    await call()
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function grantPlatformAdmin(
  _state: FormState,
  formData: FormData
) {
  const email = String(formData.get("email") ?? "").trim()
  return run(() =>
    control("/platform/admins", { method: "POST", body: { email } })
  )
}

export async function revokePlatformAdmin(user: string, _state: FormState) {
  return run(() => control(`/platform/admins/${user}`, { method: "DELETE" }))
}

export async function transferSuperAdmin(user: string, _state: FormState) {
  return run(() =>
    control("/platform/super-admin", {
      method: "POST",
      body: { user_id: user },
    })
  )
}
