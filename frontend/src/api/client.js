const BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "" : "http://localhost:8080");

export function getStoredToken() {
  return localStorage.getItem("finsync_token") || sessionStorage.getItem("finsync_token");
}

export function getStoredUser() {
  const raw = localStorage.getItem("finsync_user") || sessionStorage.getItem("finsync_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSession(token, userInfo, remember = true) {
  const store = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  other.removeItem("finsync_token");
  other.removeItem("finsync_user");
  store.setItem("finsync_token", token);
  store.setItem("finsync_user", JSON.stringify(userInfo));
}

export function updateStoredUser(userInfo) {
  if (localStorage.getItem("finsync_token")) {
    localStorage.setItem("finsync_user", JSON.stringify(userInfo));
  } else if (sessionStorage.getItem("finsync_token")) {
    sessionStorage.setItem("finsync_user", JSON.stringify(userInfo));
  }
}

export function clearSession() {
  localStorage.removeItem("finsync_token");
  localStorage.removeItem("finsync_user");
  sessionStorage.removeItem("finsync_token");
  sessionStorage.removeItem("finsync_user");
}

export async function apiFetch(path, options = {}) {
  const token = getStoredToken();

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  } catch {
    const isRemote = BASE_URL && /^https?:\/\//i.test(BASE_URL) && !/localhost|127\.0\.0\.1/.test(BASE_URL);
    throw new Error(
      isRemote
        ? `Unable to reach the FinSync cloud backend (${BASE_URL}). The Render server may be sleeping or rate-limited — please wake/redeploy it on Render and try again in a minute.`
        : "Unable to connect to the local FinSync server. Please make sure the backend is running on port 8080."
    );
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const body = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/api/auth/")) {
      clearSession();
      window.dispatchEvent(new Event("finsync:unauthorized"));
    }
    const message =
      isJson && body?.message
        ? body.message
        : typeof body === "string" && body.trim()
        ? body
        : `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    err.data = body;
    throw err;
  }

  return body;
}
