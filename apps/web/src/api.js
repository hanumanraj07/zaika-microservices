const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api"
).replace(/\/$/, "");

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    if (response.status === 401 && token) window.dispatchEvent(new Event("zaika:expired"));
    throw new Error(
      payload?.message || payload?.error || `Request failed (${response.status})`,
    );
  }
  return payload;
}

export const api = {
  restaurants: () => apiRequest("/restaurants"),
  restaurant: (id) => apiRequest(`/restaurants/${encodeURIComponent(id)}`),
  foods: (id) => apiRequest(`/restaurants/${encodeURIComponent(id)}/foods`),
  login: (data) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  register: (data) =>
    apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  orders: (token) => apiRequest("/orders", { token }),
  createOrder: (data, token, key) =>
    apiRequest("/orders", {
      headers: { "Idempotency-Key": key },
      method: "POST",
      token,
      body: JSON.stringify(data),
    }),
};
