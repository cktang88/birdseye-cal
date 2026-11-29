// Utility to handle dialogs in both Tauri and web environments

type TauriDialog = typeof import("@tauri-apps/plugin-dialog");

let tauriDialog: TauriDialog | null = null;

// Tauri v2 always injects __TAURI_INTERNALS__; __TAURI__ only exists when
// `withGlobalTauri` is enabled, which this app doesn't use.
const isTauri = () =>
  typeof window !== "undefined" &&
  ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);

// Lazy load Tauri dialog API only if in Tauri environment. A regular dynamic
// import lets Vite bundle it as a separate chunk that the web build never loads.
const getTauriDialog = async (): Promise<TauriDialog | null> => {
  if (tauriDialog) return tauriDialog;
  if (!isTauri()) return null;
  try {
    tauriDialog = await import("@tauri-apps/plugin-dialog");
    return tauriDialog;
  } catch (error) {
    console.error("Failed to load Tauri dialog API:", error);
    return null;
  }
};

/**
 * Shows a confirmation dialog that works in both Tauri and web environments
 */
export async function askConfirm(
  message: string,
  options?: {
    title?: string;
    okLabel?: string;
    cancelLabel?: string;
  }
): Promise<boolean> {
  const dialog = await getTauriDialog();

  if (dialog) {
    try {
      return await dialog.ask(message, {
        title: options?.title || "Confirm",
        okLabel: options?.okLabel || "OK",
        cancelLabel: options?.cancelLabel || "Cancel",
      });
    } catch (error) {
      console.error("Tauri dialog failed, falling back:", error);
    }
  }
  return confirm(message);
}

/**
 * Shows a message dialog that works in both Tauri and web environments
 */
export async function showMessage(
  message: string,
  options?: {
    title?: string;
    okLabel?: string;
  }
): Promise<void> {
  const dialog = await getTauriDialog();

  if (dialog) {
    try {
      await dialog.message(message, {
        title: options?.title || "Message",
        okLabel: options?.okLabel || "OK",
      });
      return;
    } catch (error) {
      console.error("Tauri dialog failed, falling back:", error);
    }
  }
  alert(message);
}
