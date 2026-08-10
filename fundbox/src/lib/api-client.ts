"use client";

/**
 * Thin client for Fundbox's own API. The browser never talks to a price
 * provider directly (spec §60): every request goes through our backend.
 */

export interface ApiError {
  code: string;
  message: string;
  field?: string;
}

export class FundboxApiError extends Error {
  constructor(readonly info: ApiError) {
    super(info.message);
    this.name = "FundboxApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
    // Session cookie is HttpOnly and sent automatically.
    credentials: "same-origin",
  });

  let payload: { ok: boolean; data?: T; error?: ApiError };
  try {
    payload = await response.json();
  } catch {
    throw new FundboxApiError({
      code: "INTERNAL",
      message: "پاسخ سرور قابل خواندن نبود. دوباره تلاش کن.",
    });
  }

  if (!response.ok || !payload.ok) {
    throw new FundboxApiError(
      payload.error ?? { code: "INTERNAL", message: "خطای غیرمنتظره‌ای رخ داد." },
    );
  }
  return payload.data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
