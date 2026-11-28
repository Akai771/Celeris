// The decryption key never reaches the server, so the uploader's browser keeps each share's link
// to let the owner copy it again. Lost if site data is cleared; the share itself is unaffected.
const STORE = "celeris:share-links";

function read(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}");
  } catch {
    return {};
  }
}

function write(links: Record<string, string>) {
  try {
    localStorage.setItem(STORE, JSON.stringify(links));
  } catch {
    // Storage blocked (private mode): the link is still shown once after upload.
  }
}

export const getSavedLink = (shareId: string): string | undefined => read()[shareId];

export function saveLink(shareId: string, link: string) {
  write({ ...read(), [shareId]: link });
}

// Drops links for shares that no longer exist.
export function pruneLinks(activeIds: string[]) {
  const keep = new Set(activeIds);
  write(Object.fromEntries(Object.entries(read()).filter(([id]) => keep.has(id))));
}
