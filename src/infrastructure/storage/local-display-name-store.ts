const STORAGE_KEY = "realtime-chat.display-name";

export function readLocalDisplayName() {
  return window.localStorage.getItem(STORAGE_KEY) ?? "";
}

export function writeLocalDisplayName(displayName: string) {
  window.localStorage.setItem(STORAGE_KEY, displayName);
}
