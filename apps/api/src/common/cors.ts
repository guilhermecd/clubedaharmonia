/**
 * Pages allowed to call the API from a browser: the web app (WEB_ORIGIN) and, outside
 * production, the web app opened from another device of the local network (a phone on the
 * same Wi-Fi, for a test with teachers: http://192.168.x.x:5173).
 */
export function isAllowedOrigin(origin: string | undefined, webOrigin: string, production: boolean): boolean {
  // no Origin header: not a browser page (curl, Swagger on the same host, tests)
  if (!origin) return true;
  if (webOrigin.split(',').some((allowed) => allowed.trim() === origin)) return true;
  if (production) return false;
  return /^http:\/\/(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+:5173$/.test(origin);
}
