import {useCallback, useRef, useState} from 'react';
import {toast} from 'sonner';

export function useCopyToClipboard(duration = 1500) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const copy = useCallback(
    async (text: string, key = 'default', toastMessage = 'Berhasil disalin') => {
      if (!text) return false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }

        setCopiedKey(key);
        toast.success(toastMessage);

        if (timerRef.current) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          setCopiedKey(null);
        }, duration);
        return true;
      } catch {
        toast.error('Gagal menyalin ke clipboard');
        return false;
      }
    },
    [duration],
  );

  const isCopied = useCallback((key = 'default') => copiedKey === key, [copiedKey]);

  return {copy, isCopied, copiedKey};
}
