// Rebuilds the site every 12 hours (Vercel cron in vercel.json), so data
// that changes without a push to CIPs master stays fresh: open pull
// requests on /proposals and the per-document banners. Vercel calls this
// with `Authorization: Bearer $CRON_SECRET`; anyone else gets a 401.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const hook = process.env.REBUILD_DEPLOY_HOOK_URL
  if (!hook) {
    return new Response('REBUILD_DEPLOY_HOOK_URL is not set', { status: 500 })
  }

  const response = await fetch(hook, { method: 'POST' })
  if (!response.ok) {
    return new Response(`Deploy hook returned ${response.status}`, {
      status: 502,
    })
  }
  return Response.json({ triggered: true })
}
