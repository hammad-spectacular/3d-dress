const API_BASE = (import.meta.env.VITE_TRYON_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

export function isTryOnConfigured() {
  return Boolean(import.meta.env.VITE_TRYON_API_URL)
}

export async function runTryOn({ person, garment }) {
  const form = new FormData()
  form.append('person', person)
  form.append('garment', garment)

  let res
  try {
    res = await fetch(`${API_BASE}/tryon`, { method: 'POST', body: form })
  } catch (err) {
    throw new Error(
      'Could not reach the try-on server. Check your connection and try again.',
    )
  }

  if (!res.ok) {
    let detail = ''
    try {
      const text = await res.text()
      detail = text.slice(0, 200)
    } catch {
      /* ignore */
    }
    throw new Error(
      `Try-on failed (HTTP ${res.status}).${detail ? ` ${detail}` : ''}`,
    )
  }

  const blob = await res.blob()
  if (!blob.type.startsWith('image/') || blob.size === 0) {
    throw new Error('The server did not return a valid image.')
  }
  return URL.createObjectURL(blob)
}
