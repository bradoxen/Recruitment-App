const N8N_BASE = process.env.N8N_WEBHOOK_URL ?? ''

export async function triggerN8nWebhook(
  path: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  if (!N8N_BASE) {
    console.warn('[n8n] No webhook URL configured — skipping')
    return { ok: false, error: 'N8N_WEBHOOK_URL not configured' }
  }
  try {
    const res = await fetch(`${N8N_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    return { ok: res.ok }
  } catch (err) {
    console.error('[n8n]', err)
    return { ok: false, error: String(err) }
  }
}
