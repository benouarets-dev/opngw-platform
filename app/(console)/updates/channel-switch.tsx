"use client"

import * as React from "react"
import { toast } from "sonner"

import type { Action } from "@/components/app/action-form"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
    <Tabs
      value={value}
      onValueChange={(next) => {
        const chosen = next as UpdateChannel
        if (chosen === value) return
        setValue(chosen)
        start(async () => {
          const result = await actions[chosen]({}, new FormData())
          if (result.error) {
            setValue(channel)
            toast.error(result.error)
          }
        })
      }}
    >
      <TabsList aria-label={t("updates.channel")} className="w-full">
        {(["final", "beta", "dev"] as const).map((c) => (
          <TabsTrigger key={c} value={c} disabled={disabled || pending}>
            {t(`updates.channel.${c}`)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
