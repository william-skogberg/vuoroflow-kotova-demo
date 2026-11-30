export type Employee = { id: string; name: string; absent: boolean; shift_start: string; shift_end: string; skills: string[] }
export type Visit = { id: string; site: string; zone: string; start: string; end: string; required_skill: string; assigned_to: string | null; escalated: boolean; description: string; priority: string }
export type Activity = { id: string; time: string; title: string; detail: string; kind: string }
export type Demo = { date: string; employees: Employee[]; tasks: Visit[]; events: Activity[]; standby: { employee_id: string; status: 'unchecked' | 'available' | 'unavailable' }; stats: { total: number; assigned: number; open: number; escalated: number; coverage: number } }
export type Candidate = { employee: Employee; reason: string; score: number | null }
export type Candidates = { eligible: Candidate[]; unavailable: Candidate[] }

function sessionId() {
  const key = 'vuoroflow-session-v1'
  const saved = localStorage.getItem(key)
  if (saved && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(saved)) return saved
  const created = crypto.randomUUID()
  localStorage.setItem(key, created)
  return created
}

export async function api<T>(path: string, method = 'GET', body?: object): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: { 'X-Demo-Session': sessionId(), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Yhteys palveluun katkesi. Yritä uudelleen.')
  }
  if (!response.ok) {
    let message = 'Pyyntö epäonnistui. Yritä uudelleen.'
    try {
      const data = await response.json()
      if (typeof data.detail === 'string') message = data.detail
    } catch { /* Keep the Finnish fallback. */ }
    throw new Error(message)
  }
  return response.json() as Promise<T>
}
