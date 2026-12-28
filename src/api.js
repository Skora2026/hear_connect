// API base URLs come from the project .env file (VITE_API_URL, VITE_MEDIA_URL).
// - Single-origin deploy (Express serves the site, or nginx proxies /api to Node): VITE_API_URL=/api
// - Split deploy (static site on one host, Node API on another): VITE_API_URL=https://api.example.com/api
//   and VITE_MEDIA_URL=https://api.example.com
const configuredApiUrl = String(import.meta.env.VITE_API_URL || "").trim();
const configuredMediaUrl = String(import.meta.env.VITE_MEDIA_URL || "").trim();

if (!configuredApiUrl) {
  throw new Error("VITE_API_URL is not set. Add it to the project .env file and rebuild.");
}

export const API_URL = configuredApiUrl.replace(/\/+$/, "");
export const MEDIA_URL = configuredMediaUrl.replace(/\/+$/, "");

// Wipe any legacy token/profile keys that older builds may have left in localStorage.
try {
  localStorage.removeItem("hc_admin_token");
  localStorage.removeItem("hc_admin");
} catch {
  // Storage may be disabled in private windows.
}

function handleUnauthorized(status, path) {
  const isLogin = path.includes("/admin/login");
  const isSessionProbe = path.includes("/admin/me");
  // A wrong current password also answers 401 but the session is still valid.
  const isPasswordChange = path.includes("/admin/password");
  if (
    status === 401 &&
    !isLogin &&
    !isSessionProbe &&
    !isPasswordChange &&
    window.location.pathname.startsWith("/admin")
  ) {
    window.location.href = "/admin/login";
  }
}

async function request(method, path, body) {
  const headers = {};
  const init = {
    method,
    headers,
    credentials: "include",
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
    handleUnauthorized(response.status, path);
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.response = { status: response.status, data };
    throw error;
  }

  return { data, headers: response.headers };
}

async function fetchBlob(path) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    handleUnauthorized(response.status, path);
    const error = new Error(`Request failed (${response.status})`);
    error.response = { status: response.status, data: null };
    throw error;
  }

  return response.blob();
}

export function toArray(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

export function apiError(error, fallback = "Something went wrong") {
  const message = error?.response?.data?.error;
  if (message) return message;
  if (error?.name === "TimeoutError" || error?.name === "AbortError") {
    return "The request timed out. Please try again.";
  }
  return fallback;
}

export function mediaUrl(src) {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  if (src.startsWith("/uploads")) return `${MEDIA_URL}${src}`;
  return src;
}

/**
 * Derive a width variant (-800.webp, -160.webp) for imported catalogue media.
 * Admin-uploaded files under /uploads/ or external URLs stay untouched.
 */
export function sizedMedia(src, width) {
  if (!src || !width) return mediaUrl(src);
  if (typeof src === "string" && src.startsWith("/media/") && /\.webp$/i.test(src)) {
    return mediaUrl(String(src).replace(/\.webp$/i, `-${width}.webp`));
  }
  return mediaUrl(src);
}

const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
  getBlob: (path) => fetchBlob(path),
};

export default api;
