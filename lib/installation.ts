import AsyncStorage from "@react-native-async-storage/async-storage";

const INSTALLATION_KEY = "daymark.installation-id.v1";
const ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;

let cachedInstallationId: string | null = null;
let pendingInstallationId: Promise<string> | null = null;

function createInstallationId(): string {
  const cryptoApi = globalThis.crypto;

  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return cryptoApi.randomUUID();
  }

  // This identifier groups an installation's rows; it is not a password or session token.
  const random = Math.random().toString(36).slice(2, 12);
  return `daymark-${Date.now().toString(36)}-${random}`;
}

/**
 * Load the anonymous installation identifier used to scope task rows.
 * AsyncStorage keeps it across refreshes and app launches on web and native.
 */
async function loadInstallationId(): Promise<string> {
  if (cachedInstallationId) {
    return cachedInstallationId;
  }

  try {
    const stored = await AsyncStorage.getItem(INSTALLATION_KEY);
    if (stored && ID_PATTERN.test(stored)) {
      cachedInstallationId = stored;
      return stored;
    }
  } catch {
    console.warn("[Installation] Could not read the local identifier");
  }

  const nextId = createInstallationId();
  cachedInstallationId = nextId;

  try {
    await AsyncStorage.setItem(INSTALLATION_KEY, nextId);
  } catch {
    // The current session can still run; the server will scope its tasks in-memory.
    console.warn("[Installation] Could not persist the local identifier");
  }

  return nextId;
}

/** Reuse one in-flight read so StrictMode and concurrent callers cannot create two IDs. */
export function getInstallationId(): Promise<string> {
  if (cachedInstallationId) {
    return Promise.resolve(cachedInstallationId);
  }

  if (!pendingInstallationId) {
    pendingInstallationId = loadInstallationId().finally(() => {
      pendingInstallationId = null;
    });
  }

  return pendingInstallationId;
}
