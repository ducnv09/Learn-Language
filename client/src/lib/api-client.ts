const BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api'

const PASSWORD_KEY = 'learnlang.password'

/** Fired when the API answers 401; the app shows a password prompt. */
export const AUTH_REQUIRED_EVENT = 'learnlang:auth-required'

export function savePassword(password: string) {
  try {
    localStorage.setItem(PASSWORD_KEY, password)
  } catch {
    /* storage unavailable: the prompt will show again next time */
  }
}

function readPassword() {
  try {
    return localStorage.getItem(PASSWORD_KEY)
  } catch {
    return null
  }
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

interface RequestOptions {
  /** Milliseconds before the request is aborted. */
  timeout?: number
}

// Generous default: a free-tier server that has gone to sleep needs up to a minute to wake.
async function request<T>(method: string, path: string, body?: unknown, { timeout = 90_000 }: RequestOptions = {}): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  const isForm = body instanceof FormData

  const headers: Record<string, string> = {}
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  const password = readPassword()
  if (password) headers.Authorization = `Bearer ${password}`

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    })

    const data: unknown = res.status === 204 ? null : await res.json().catch(() => null)
    if (res.status === 401) {
      window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT))
      throw new ApiError('Cần nhập mật khẩu.', 401)
    }
    if (!res.ok) {
      const body = data as { error?: string; requestId?: string } | null
      const message = body?.error ?? `Lỗi ${res.status}`
      // The id finds this request's lines in the server logs (Render → Logs → search).
      const requestId = body?.requestId ?? res.headers.get('X-Request-Id')
      throw new ApiError(requestId ? `${message} (mã: ${requestId})` : message, res.status)
    }
    return data as T
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Máy chủ phản hồi quá lâu. Vui lòng thử lại.', 0)
    }
    throw new ApiError('Không kết nối được máy chủ.', 0)
  } finally {
    clearTimeout(timer)
  }
}

export const api = {
  get: <T>(path: string, opts?: RequestOptions) => request<T>('GET', path, undefined, opts),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>('POST', path, body, opts),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>('PUT', path, body, opts),
  delete: <T>(path: string, opts?: RequestOptions) => request<T>('DELETE', path, undefined, opts),
}
