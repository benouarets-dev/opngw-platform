"use client"

import { SearchIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"

const noSubscribe = () => () => {}
const isMac = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)

/** A destination of the quick search. */
export type SearchItem = { title: string; href: string; section: string }

/**
 * "Find" in the top bar: a command dialog (also ⌘K / Ctrl+K) to jump to pages, grouped by
 * section. `onNavigate` takes the router (e.g. `router.push`); by default the page is loaded.
 */
export function SearchCommand({
  items,
  onNavigate,
  label = "Find",
  placeholder = "Quick search…",
  empty = "Nothing found.",
}: {
  items: SearchItem[]
  onNavigate?: (href: string) => void
  /** Text and accessible name of the button. */
  label?: string
  placeholder?: string
  empty?: string
}) {
  const [open, setOpen] = React.useState(false)
  // The platform is only known in the browser; the server renders the Ctrl hint.
  const mac = React.useSyncExternalStore(noSubscribe, isMac, () => false)

  // ⌘K / Ctrl+K while the button is mounted (a ref callback with cleanup, no effect).
  const shortcut = React.useCallback((node: HTMLButtonElement | null) => {
    if (!node) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((o) => !o)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  const sections = [...new Set(items.map((i) => i.section))]
  return (
    <>
      <Button
        ref={shortcut}
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label={label}
        className="w-8 justify-start gap-2 border border-border bg-transparent px-2 text-muted-foreground hover:bg-transparent hover:text-foreground sm:w-52 dark:bg-transparent dark:hover:bg-transparent"
      >
        <SearchIcon />
        <span className="hidden flex-1 text-left sm:inline">{label}…</span>
        <Kbd className="hidden sm:inline-flex">{mac ? "⌘K" : "Ctrl K"}</Kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={placeholder}
        description={placeholder}
      >
        <Command>
          <CommandInput placeholder={placeholder} />
          <CommandList>
            <CommandEmpty>{empty}</CommandEmpty>
            {sections.map((section) => (
              <CommandGroup key={section} heading={section}>
                {items
                  .filter((i) => i.section === section)
                  .map((item) => (
                    <CommandItem
                      key={item.href}
                      value={`${item.title} ${item.section}`}
                      onSelect={() => {
                        setOpen(false)
                        if (onNavigate) onNavigate(item.href)
                        else window.location.assign(item.href)
                      }}
                    >
                      {item.title}
                    </CommandItem>
                  ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
