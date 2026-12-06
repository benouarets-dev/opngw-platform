"use client"

import * as React from "react"

import { toggleVariants } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

/** One segment of a segmented control. */
export interface Segment {
  value: string
  /** The visible text; with `iconOnly` the accessible name and tooltip. */
  label: string
  /**
   * A component, or an element such as `<GlobeIcon />` (elements also work from a Server
   * Component, where component functions cannot be passed to this client item).
   */
  icon?:
    | React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
    | React.ReactElement
  disabled?: boolean
  /**
   * Makes the segment a link (server-driven choices, e.g. `?protocol=saml`). When any segment has
   * an `href` the control renders links: the segment in `value` gets `aria-current="page"`, Tab
   * moves between the links and Enter follows one, like any navigation.
   */
  href?: string
}

function SegmentIcon({ icon: Icon }: { icon: Segment["icon"] }) {
  if (!Icon) return null
  if (React.isValidElement(Icon))
    return (
      <span aria-hidden className="contents">
        {Icon}
      </span>
    )
  const Component = Icon as React.ComponentType<{
    className?: string
    "aria-hidden"?: boolean
  }>
  return <Component aria-hidden />
}

const SIZES = {
  sm: "h-6 px-2 text-xs",
  default: "h-7 px-2.5 text-sm",
  lg: "h-8 px-3 text-sm",
} as const

/**
 * A row of segments with labels, icons or both, for one choice (a view, a unit, a period) or
 * several (`multiple`). Arrow keys move between segments; a single control never ends up empty.
 * The value is a list, as in the toggle group; inside a form each value is posted under `name`.
 *
 * Link mode for server-driven choices: give each segment an `href` and the active one in `value`
 * (from the URL); the control renders a `<nav>` of links (through `linkAs`, e.g. Next.js `Link`)
 * with the same look, `aria-current="page"` on the active link and no client state, so a Server
 * Component page can drive it without callbacks (pass `linkAs` from there as a client reference: a
 * `"use client"` module re-exporting `next/link`).
 */
export function SegmentedControl({
  segments,
  value: valueProp,
  defaultValue,
  onValueChange,
  multiple = false,
  name,
  id,
  disabled,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
  "aria-labelledby": labelledBy,
  "aria-label": ariaLabel,
  size = "default",
  iconOnly = false,
  stretch = false,
  linkAs: LinkAs = "a",
  className,
}: {
  /** The segments in order. */
  segments: Segment[]
  /** The pressed values. Leave undefined for an uncontrolled control. */
  value?: string[]
  /** Defaults to the first segment for a single control. */
  defaultValue?: string[]
  /** Called with the new value on every change. */
  onValueChange?: (value: string[]) => void
  /** Several segments can be pressed at once. */
  multiple?: boolean
  /** Posts each pressed value under this name inside a form. */
  name?: string
  /** The group's id, the target of `<Label htmlFor>` (pair it with `aria-labelledby`). */
  id?: string
  /** Dims the control and blocks changes. */
  disabled?: boolean
  /** Shows the destructive border and ring, like the shadcn Input. */
  "aria-invalid"?: boolean
  /** Ids of the description and error under the field. */
  "aria-describedby"?: string
  /** Ids of the elements that name the field (set by `FormField`). */
  "aria-labelledby"?: string
  /** The accessible name when no label is tied to the field. */
  "aria-label"?: string
  /** Segment height: `sm` (h-6), `default` (h-7) or `lg` (h-8), plus 4px of track. */
  size?: keyof typeof SIZES
  /** Only icons are shown; labels become accessible names and tooltips. */
  iconOnly?: boolean
  /** The segments share the full width. */
  stretch?: boolean
  /** The link component of segments with `href`, e.g. Next.js `Link`; defaults to `<a>`. */
  linkAs?: React.ElementType
  /** Classes of the outer element. */
  className?: string
}) {
  const [inner, setInner] = React.useState<string[]>(
    defaultValue ?? (multiple || !segments[0] ? [] : [segments[0].value])
  )
  const value = valueProp ?? inner
  const item = (pressed: boolean) =>
    cn(
      SIZES[size],
      "min-w-0 gap-1.5 rounded-md! border-0 font-medium text-muted-foreground hover:bg-background/60 hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs dark:aria-pressed:bg-input/60",
      iconOnly && "aspect-square px-0",
      stretch && "flex-1",
      pressed &&
        "bg-background text-foreground shadow-xs hover:bg-background dark:bg-input/60"
    )
  if (segments.some((s) => s.href !== undefined)) {
    return (
      <nav
        data-slot="segmented-control"
        id={id}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        data-invalid={invalid || undefined}
        data-disabled={disabled || undefined}
        className={cn(
          "flex w-fit items-center gap-0.5 rounded-lg bg-muted p-0.5 data-invalid:ring-2 data-invalid:ring-destructive/40",
          stretch && "flex w-full",
          className
        )}
      >
        {segments.map((segment) => {
          const current = value.includes(segment.value)
          const off = disabled || segment.disabled || !segment.href
          const cls = cn(
            toggleVariants(),
            item(current),
            off && "pointer-events-none opacity-50"
          )
          const content = (
            <>
              <SegmentIcon icon={segment.icon} />
              {!iconOnly && <span className="truncate">{segment.label}</span>}
            </>
          )
          return off ? (
            <span
              key={segment.value}
              role="link"
              aria-disabled="true"
              aria-current={current ? "page" : undefined}
              aria-label={iconOnly ? segment.label : undefined}
              title={iconOnly ? segment.label : undefined}
              className={cls}
            >
              {content}
            </span>
          ) : (
            <LinkAs
              key={segment.value}
              href={segment.href}
              aria-current={current ? "page" : undefined}
              aria-label={iconOnly ? segment.label : undefined}
              title={iconOnly ? segment.label : undefined}
              className={cls}
            >
              {content}
            </LinkAs>
          )
        })}
      </nav>
    )
  }
  return (
    <>
      <ToggleGroup
        data-slot="segmented-control"
        id={id}
        value={value}
        multiple={multiple}
        disabled={disabled}
        spacing={0}
        onValueChange={(next) => {
          if (!multiple && next.length === 0) return
          if (valueProp === undefined) setInner(next)
          onValueChange?.(next)
        }}
        data-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-labelledby={labelledBy}
        aria-label={ariaLabel}
        className={cn(
          "gap-0.5 rounded-lg bg-muted p-0.5 data-invalid:ring-2 data-invalid:ring-destructive/40",
          stretch && "flex w-full",
          className
        )}
      >
        {segments.map(({ value: v, label, icon, disabled }) => (
          <ToggleGroupItem
            key={v}
            value={v}
            disabled={disabled}
            aria-label={iconOnly ? label : undefined}
            title={iconOnly ? label : undefined}
            className={item(false)}
          >
            <SegmentIcon icon={icon} />
            {!iconOnly && <span className="truncate">{label}</span>}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {name &&
        value.map((v) => (
          <input
            key={v}
            type="hidden"
            name={name}
            value={v}
            disabled={disabled}
          />
        ))}
    </>
  )
}
