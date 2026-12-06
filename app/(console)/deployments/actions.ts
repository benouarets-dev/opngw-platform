"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import type { FormState } from "@/lib/types"

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

/** Requests nodes from a provider; the control plane creates them in the background. */
export async function deployNodes(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  try {
    await control("/platform/infrastructure/provisioning-jobs", {
      method: "POST",
      body: {
        provider_id: text(formData, "provider_id"),
        role: text(formData, "role"),
        region: text(formData, "region") || null,
        location: text(formData, "location"),
        size: text(formData, "size"),
        count: Number(formData.get("count") ?? 1),
      },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/deployments")
  return { ok: true }
}

/** Removes a job's node: a ready node drains first, any other job is cancelled. */
export async function removeNode(
  id: string,
  _state: FormState
): Promise<FormState> {
  try {
    await control(`/platform/infrastructure/provisioning-jobs/${id}`, {
      method: "DELETE",
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/deployments")
  return { ok: true }
}
