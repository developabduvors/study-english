/**
 * Full page load after login, logout or a password reset. A client-side push would keep the
 * router cache from the previous session; a fresh load re-runs the proxy and remounts the shell.
 */
export function reloadTo(path: string): void {
  window.location.assign(path);
}
