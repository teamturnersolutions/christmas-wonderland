export class ApiError extends Error {
  status: number
  detail: unknown
  constructor(status: number, message: string, detail?: unknown) {
    super(message)
    this.status = status
    this.detail = detail
  }
}

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const detail = body?.detail
    const msg = typeof detail === 'string' ? detail : detail?.message ?? `Request failed (${res.status})`
    throw new ApiError(res.status, msg, detail)
  }
  return body as T
}

const base = '/api/v1'

export const api = {
  get: <T>(path: string) => fetch(base + path, { credentials: 'same-origin' }).then(handle<T>),
  send: <T>(method: string, path: string, json?: unknown) =>
    fetch(base + path, {
      method,
      credentials: 'same-origin',
      headers: json === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: json === undefined ? undefined : JSON.stringify(json),
    }).then(handle<T>),
  upload: <T>(path: string, form: FormData, headers?: Record<string, string>) =>
    fetch(base + path, { method: 'POST', body: form, headers, credentials: 'same-origin' }).then(handle<T>),
}

export function newIdempotencyKey(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}
