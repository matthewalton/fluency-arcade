import { API_URL, authClient } from "./authClient";

/**
 * A call to one of the server's API routes as the signed-in account: the
 * session's cookie comes from the secure store, as Better Auth's Expo
 * plugin documents. Rejects when offline or when the server refuses it.
 */
export async function api(
  path: string,
  init?: Omit<RequestInit, "headers"> & { headers?: Record<string, string> },
): Promise<Response> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    // The cookie is sent by hand; the device's own cookie jar stays out of it.
    credentials: "omit",
    headers: { ...init?.headers, Cookie: await authClient.getCookie() },
  });

  if (!response.ok) {
    throw new Error(`${path}: ${response.status}`);
  }

  return response;
}
