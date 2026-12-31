import { clearAuthToken, getAuthToken } from './authStorage.js'

export class ApiError extends Error {
  constructor(
    message,
    { status = 0, code = 'API_ERROR', isNetworkError = false, payload = null } = {}
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.isNetworkError = isNetworkError
    this.payload = payload
    this.fieldErrors = payload?.fieldErrors ?? null
  }
}

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

export function normalizeApiBaseUrl(rawBaseUrl) {
  if (typeof rawBaseUrl !== 'string') return ''
  const trimmed = rawBaseUrl.trim()
  if (!trimmed) return ''
  return trimmed.replace(/\/+$/, '')
}

function getDefaultBaseUrl() {
  try {
    return normalizeApiBaseUrl(import.meta.env?.VITE_API_BASE_URL)
  } catch {
    return ''
  }
}

export async function apiRequest(
  path,
  {
    method = 'GET',
    body,
    headers = {},
    signal,
    skipAuth = false,
    skipUnauthorizedHandler = false,
    tokenOverride,
    baseUrl = getDefaultBaseUrl(),
    fetchImpl = globalThis.fetch,
  } = {}
) {
  if (typeof fetchImpl !== 'function') {
    throw new ApiError('Fetch API is unavailable in this environment.', {
      code: 'FETCH_UNAVAILABLE',
      isNetworkError: true,
    })
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${normalizeApiBaseUrl(baseUrl)}${normalizedPath}`
  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  }

  if (!skipAuth) {
    const token = tokenOverride ?? getAuthToken()
    if (token && !requestHeaders.Authorization) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  const init = {
    method,
    headers: requestHeaders,
    signal,
  }

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetchImpl(url, init)
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err
    }
    throw new ApiError(
      'Unable to reach the MediQueue server. Verify that the API service is running and try again.',
      {
        status: 0,
        code: 'NETWORK_ERROR',
        isNetworkError: true,
      }
    )
  }

  const contentType = response.headers?.get?.('content-type') ?? ''
  let payload = null
  let rawText = ''
  try {
    if (contentType.includes('application/json')) {
      payload = await response.json()
    } else {
      rawText = await response.text()
      if (rawText) {
        try {
          payload = JSON.parse(rawText)
        } catch {
          payload = null
        }
      }
    }
  } catch {
    payload = null
  }

  if (!payload && response.status >= 500) {
    throw new ApiError(
      'Unable to connect to the MediQueue backend server. Check that Express and MongoDB are running, then retry.',
      {
        status: response.status,
        code: 'API_UNAVAILABLE',
        isNetworkError: true,
      }
    )
  }

  if (response.status === 401 && !skipUnauthorizedHandler) {
    clearAuthToken()
    unauthorizedHandler?.(payload)
  }

  if (!response.ok || !payload || payload.ok === false) {
    const errorMessage =
      payload?.error ||
      (rawText && rawText.length < 200 ? rawText : '') ||
      `Request failed with status ${response.status}.`
    throw new ApiError(errorMessage, {
      status: response.status,
      code: payload?.code || 'HTTP_ERROR',
      isNetworkError: response.status === 0 || response.status >= 502,
      payload,
    })
  }

  return payload
}

export function apiGet(path, options) {
  return apiRequest(path, { ...options, method: 'GET' })
}

export function apiPost(path, body, options) {
  return apiRequest(path, { ...options, method: 'POST', body })
}

export function apiPatch(path, body, options) {
  return apiRequest(path, { ...options, method: 'PATCH', body })
}

export function apiPut(path, body, options) {
  return apiRequest(path, { ...options, method: 'PUT', body })
}

export function apiDelete(path, options) {
  return apiRequest(path, { ...options, method: 'DELETE' })
}
