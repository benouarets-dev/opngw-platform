"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import type { FormState } from "@/lib/types"

const email = (formData: FormData) =>
  String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()

/** Everything stored about an account as a JSON download (GDPR Art. 15; audited). */
export async function exportAccount(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const address = email(formData)
  try {
    const data = await control<unknown>(
      `/platform/users/export?email=${encodeURIComponent(address)}`
    )
    return {
      ok: true,
      download: {
        name: `opngw-account-${address}.json`,
        type: "application/json",
        base64: Buffer.from(JSON.stringify(data, null, 2)).toString("base64"),
      },
    }
  } catch (error) {
    return { error: errorMessage(error) }
  }
}

/** Erases an account (GDPR Art. 17); audit records keep a pseudonymous reference. */
export async function eraseAccount(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  try {
    await control("/platform/users/erase", {
      method: "POST",
      body: { email: email(formData) },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  return { ok: true }
}

/**
 * Removes another person's device (a lost phone): its app session ends (audited as
 * `app.device.remove`). The control plane refuses an administrator's own devices.
 */
export async function removeUserDevice(
  address: string,
  id: string,
  _state: FormState
): Promise<FormState> {
  try {
    await control(
      `/platform/users/${encodeURIComponent(address)}/app-devices/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    )
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/privacy")
  return { ok: true }
}
