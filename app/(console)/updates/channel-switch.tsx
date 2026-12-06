"use client"

import * as React from "react"
import { toast } from "sonner"

import type { Action } from "@/components/app/action-form"
import { SegmentedControl } from "@/components/opngw/segmented-control"
import { useI18n } from "@/lib/i18n/client"
import type { UpdateChannel } from "@/lib/types"

/** Final, beta or dev releases: a segmented control that saves on change (locked while updating). */
export function ChannelSwitch({
  channel,
  actions,
  disabled,
}: {
  channel: UpdateChannel
  /** `setChannel` bound to each channel. */
  actions: Record<UpdateChannel, Action>
  disabled?: boolean
}) {
  const { t } = useI18n()
  const [pending, start] = React.useTransition()
  const [value, setValue] = React.useState(channel)
  return (
    <SegmentedControl
      aria-label={t("updates.channel")}
      stretch
      disabled={disabled || pending}
      value={[value]}
      segments={(["final", "beta", "dev"] as const).map((c) => ({
        value: c,
        label: t(`updates.channel.${c}`),
      }))}
      onValueChange={([next]) => {
        const chosen = next as UpdateChannel | undefined
        if (!chosen || chosen === value) return
        setValue(chosen)
        start(async () => {
          const result = await actions[chosen]({}, new FormData())
          if (result.error) {
            setValue(channel)
            toast.error(result.error)
          }
        })
      }}
    />
  )
}
