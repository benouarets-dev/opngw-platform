"use client"

import { SparklesIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { useActionFormLabels } from "@/components/app/action-form"
import { PlatformBrand } from "@/components/app/platform-brand"
import { CreateFlow as BaseCreateFlow } from "@/components/opngw/create-flow"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useI18n } from "@/lib/i18n/client"

export type { CreateStep } from "@/components/opngw/create-flow"

/**
 * @opngw/create-flow as a page of the platform: the platform where the console has its
 * organization switcher, "Ask AI" (coming soon), Next.js navigation and the texts of this app.
 */
export function CreateFlow(props: React.ComponentProps<typeof BaseCreateFlow>) {
  const { t } = useI18n()
  const router = useRouter()
  const labels = useActionFormLabels()
  return (
    <BaseCreateFlow
      brand={
        <PlatformBrand
          plain
          label={t("console.platformShort")}
          href={props.cancelHref}
        />
      }
      actions={
        <Tooltip>
          <TooltipTrigger
            render={<span className="inline-flex" tabIndex={0} />}
          >
            <Button variant="ghost" size="sm" disabled>
              <SparklesIcon data-icon="inline-start" />
              {t("create.askAi")}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("nav.agentSoon")}</TooltipContent>
        </Tooltip>
      }
      onDone={router.push}
      linkAs={Link}
      {...props}
      labels={{
        ...labels,
        back: t("common.back"),
        next: t("common.next"),
        done: t("common.done"),
        close: t("common.close"),
        ...props.labels,
      }}
    />
  )
}
