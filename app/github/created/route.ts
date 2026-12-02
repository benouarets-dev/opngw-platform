/**
 * Return from GitHub after creating the app from the manifest. Cross-site navigation carries no
 * `SameSite=Strict` session, so a tiny page continues on the console, where the administrator
 * finishes the setup.
 */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code") ?? ""
  const target = /^[0-9A-Za-z]{1,100}$/.test(code)
    ? `/github?${new URLSearchParams({ code })}`
    : "/github"
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${target}"><title>opngw</title><a href="${target}">Continue</a>`,
    {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
      },
    }
  )
}
