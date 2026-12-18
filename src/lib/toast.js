import { toastManager } from "@/components/ui/toast";

// Same call shape as the sonner toasts this replaced — toast(title, opts),
// toast.success / .error / .info / .warning — shown through the Base UI
// toastManager (components/ui/toast). duration: Infinity keeps a toast open
// until dismissed; closeButton adds a dismiss button.
const show =
  (type) =>
  (title, { description, duration, closeButton } = {}) =>
    toastManager.add({
      title,
      description,
      ...(type ? { type } : {}),
      ...(duration === Infinity ? { timeout: 0 } : duration ? { timeout: duration } : {}),
      ...(closeButton || duration === Infinity ? { data: { closeButton: true } } : {}),
    });

export const toast = Object.assign(show(null), {
  success: show("success"),
  error: show("error"),
  info: show("info"),
  warning: show("warning"),
});
