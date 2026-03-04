export function useApiHeaders() {
  const token = import.meta.client ? localStorage.getItem('openclaw_token') ?? '' : ''
  return {
    Authorization: `Bearer ${token}`
  }
}

export async function apiGet<T>(url: string): Promise<T> {
  const headers = useApiHeaders()
  const data = await $fetch<T>(url, { headers })
  return data
}

export async function apiPost<T>(url: string, body: unknown): Promise<T> {
  const headers = useApiHeaders()
  const data = await $fetch<T>(url, { method: 'POST', body, headers })
  return data
}
