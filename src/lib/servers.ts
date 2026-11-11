/**
 * Removes SSH credentials before a server is sent to the browser.
 * Secrets must never leave the server: the edit form treats an empty value as
 * "keep the stored credential" instead of round-tripping it through the client.
 */
export function toClientServer<
  T extends { password: string | null; sshKey: string | null }
>(server: T) {
  const { password, sshKey, ...safe } = server
  return { ...safe, hasPassword: Boolean(password), hasSshKey: Boolean(sshKey) }
}
