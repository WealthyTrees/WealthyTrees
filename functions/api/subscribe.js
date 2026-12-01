/* POST /api/subscribe — stores one Web Push subscription in KV.
   Body: the push subscription object from pushManager.subscribe()
   { endpoint, keys: { p256dh, auth } }.
   Stored under key "sub:<base64url of endpoint>" so re-subscribing
   the same browser just overwrites itself (no duplicates).
   KV binding: PUSH_SUBS (namespace WT_PUSH_SUBS). */
export async function onRequestPost(context) {
  try {
    const sub = await context.request.json();
    if (!sub || typeof sub.endpoint !== "string" || !sub.keys) {
      return new Response(JSON.stringify({ ok: false, error: "bad subscription" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    const key = "sub:" + btoa(sub.endpoint).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    await context.env.PUSH_SUBS.put(key, JSON.stringify(sub));
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: "server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
