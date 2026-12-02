"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import type { FormState, Node } from "@/lib/types"

export async function registerNode(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  let created: { node: Node; token: string; signing_key: string }
  try {
    created = await control("/nodes", {
      method: "POST",
      body: {
        name: String(formData.get("name") ?? "").trim(),
        role: formData.get("role"),
        region: String(formData.get("region") ?? "").trim() || null,
      },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/nodes")
  return {
    ok: true,
    secret: `token: ${created.token}\nsigning_key: ${created.signing_key}`,
  }
}

export async function createSetupKey(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  let created: { secret: string }
  try {
    created = await control("/setup-keys", {
      method: "POST",
      body: {
        name: String(formData.get("name") ?? "").trim(),
        role: formData.get("role"),
        region: String(formData.get("region") ?? "").trim() || null,
        ttl_hours: Number(formData.get("ttl_hours") ?? 24),
        max_uses: Number(formData.get("max_uses") ?? 1),
        requires_approval: formData.get("requires_approval") === "on",
      },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/nodes")
  return { ok: true, secret: created.secret }
}

/** Revokes a setup key, approves or rotates a node (the action names the endpoint). */
async function post(
  path: string,
  method: "POST" | "DELETE"
): Promise<FormState> {
  try {
    await control(path, { method })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/nodes")
  return { ok: true }
}

export async function revokeSetupKey(
  id: string,
  _state: FormState
): Promise<FormState> {
  return post(`/setup-keys/${id}`, "DELETE")
}

export async function approveNode(
  id: string,
  _state: FormState
): Promise<FormState> {
  return post(`/nodes/${id}/approve`, "POST")
}

export async function rotateNode(
  id: string,
  _state: FormState
): Promise<FormState> {
  return post(`/nodes/${id}/rotate`, "POST")
}

export async function removeNode(
  id: string,
  _state: FormState
): Promise<FormState> {
  try {
    await control(`/nodes/${id}`, { method: "DELETE" })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/nodes")
  return { ok: true }
}
