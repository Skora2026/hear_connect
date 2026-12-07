// Same-origin by default. Express serves the built storefront and /api from one process,
// so a deployed site must never fall back to a developer's localhost. VITE_API_URL and
// VITE_MEDIA_URL are only needed when the API lives on a different host.
export const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
export const MEDIA_URL = (import.meta.env.VITE_MEDIA_URL || "").replace(/\/+$/, "");

export const TOKEN_KEY = "hc_admin_token";
export const ADMIN_KEY = "hc_admin";

async function request(method, path, body) {
  const headers = {};
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;

  const init = {
    method,
    headers,
    signal: AbortSignal.timeout(20000),
  };

  if (body !== undefined) {
    if (body instanceof FormData) {
      init.body = body;
    } else {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
  }

  const response = await fetch(`${API_URL}${path}`, init);
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const isLogin = path.includes("/admin/login");
    if (response.status === 401 && !isLogin && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ADMIN_KEY);
      if (window.location.pathname.startsWith("/admin")) {
        window.location.href = "/admin/login";
      }
    }
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.response = { status: response.status, data };
    throw error;
  }

  return { data, headers: response.headers };
}

const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
};

/** Turn a stored image path like /uploads/a.png into a full URL. */
export function mediaUrl(src) {
  if (!src) return "";
  if (/^https?:\/\//.test(src)) return src;
  return `${MEDIA_URL}${src}`;
}

/** Human readable message from an API error. */
export function apiError(error, fallback = "Something went wrong. Please try again.") {
  return error?.response?.data?.error || fallback;
}

export default api;
