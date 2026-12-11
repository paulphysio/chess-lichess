export class UpstreamError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

const UA = "ChessLens/1.0 (open-source stats viewer)";

export async function getJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "User-Agent": UA, Accept: "application/json", ...(init.headers || {}) },
    cache: "no-store",
  });
  if (res.status === 404) throw new UpstreamError("Player not found", 404);
  if (res.status === 429) throw new UpstreamError("Rate limited by the chess site — try again in a minute", 429);
  if (!res.ok) throw new UpstreamError(`Upstream error ${res.status}`, 502);
  return (await res.json()) as T;
}

export async function getText(url: string, init: RequestInit = {}): Promise<string> {
  const res = await fetch(url, {
    ...init,
    headers: { "User-Agent": UA, ...(init.headers || {}) },
    cache: "no-store",
  });
  if (res.status === 404) throw new UpstreamError("Player not found", 404);
  if (res.status === 429) throw new UpstreamError("Rate limited by the chess site — try again in a minute", 429);
  if (!res.ok) throw new UpstreamError(`Upstream error ${res.status}`, 502);
  return res.text();
}
