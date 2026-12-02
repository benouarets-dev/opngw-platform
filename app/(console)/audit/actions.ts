"use server"

import { controlText, errorMessage } from "@/lib/control"
import type { FormState } from "@/lib/types"

/** The whole audit log with its signed checkpoints as a JSON Lines download (ADR-0037). */
export async function exportAudit(_state: FormState): Promise<FormState> {
  try {
    const lines = await controlText("/audit/export")
    return {
      ok: true,
      download: {
        name: "opngw-audit.jsonl",
        type: "application/x-ndjson",
        base64: Buffer.from(lines).toString("base64"),
      },
    }
  } catch (error) {
    return { error: errorMessage(error) }
  }
}
