"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import type { FormState } from "@/lib/types"

export async function setupPki(_state: FormState): Promise<FormState> {
  try {
    await control("/pki/setup", { method: "POST" })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function takeRootOffline(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const t = await getT()
  const password = String(formData.get("password") ?? "")
  if (password !== String(formData.get("password_repeat") ?? ""))
    return { error: t("pki.passwordMismatch") }
  if (formData.get("confirm") !== "on")
    return { error: t("pki.confirmRequired") }
  try {
    const exported = await control<{ pkcs12_base64: string }>(
      "/pki/ca/root/offline",
      {
        method: "POST",
        body: { password },
      }
    )
    // No revalidation here: the page would re-render without this form and drop the one-time
    // download. The status updates on the next navigation.
    return {
      ok: true,
      download: {
        name: "opngw-root-ca.p12",
        type: "application/x-pkcs12",
        base64: exported.pkcs12_base64,
      },
    }
  } catch (error) {
    return { error: errorMessage(error) }
  }
}

export async function bringRootOnline(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const file = formData.get("file")
  if (!(file instanceof File) || file.size === 0)
    return { error: (await getT())("pki.file") }
  try {
    const pkcs12 = Buffer.from(await file.arrayBuffer()).toString("base64")
    await control("/pki/ca/root/online", {
      method: "POST",
      body: {
        pkcs12_base64: pkcs12,
        password: String(formData.get("password") ?? ""),
      },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/pki")
  return { ok: true }
}
