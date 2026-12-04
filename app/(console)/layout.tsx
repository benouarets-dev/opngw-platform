import { PlatformShell } from "@/components/app/platform-shell"
import { getMe } from "@/lib/session"

/** The signed-in platform console: the fixed sidebar, the top bar and the page at full width. */
export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const me = await getMe()
  return (
    <PlatformShell me={me}>
      <div className="flex w-full flex-1 flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
        {children}
      </div>
    </PlatformShell>
  )
}
