/**
 * Resolves the public application base URL at runtime without trailing slash.
 * Prefers runtime `APP_URL`, then non-localhost `NEXT_PUBLIC_APP_URL`, and
 * finally derives the origin from incoming proxy/host headers so local builds
 * deployed to cPanel do not stay pinned to `http://localhost:3000`.
 *
 * @param {Request} [req]
 * @returns {string}
 */
export function getAppUrl(req) {
  const runtimeUrl = process.env.APP_URL?.trim();
  if (runtimeUrl) {
    return runtimeUrl.replace(/\/+$/, "");
  }

  const publicUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const isLocalhostPublicUrl =
    !publicUrl || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(publicUrl);

  if (publicUrl && !isLocalhostPublicUrl) {
    return publicUrl.replace(/\/+$/, "");
  }

  if (req) {
    const rawHost =
      req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
    const host = rawHost.split(",")[0].trim();

    if (host) {
      const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
      const rawProto = req.headers.get("x-forwarded-proto") || "";
      const proto = rawProto.split(",")[0].trim() || (isLocalHost ? "http" : "https");
      return `${proto}://${host}`.replace(/\/+$/, "");
    }

    try {
      const origin = new URL(req.url).origin;
      if (origin && origin !== "null") {
        return origin.replace(/\/+$/, "");
      }
    } catch {
      // Fall through to default
    }
  }

  return (publicUrl || "http://localhost:3000").replace(/\/+$/, "");
}
