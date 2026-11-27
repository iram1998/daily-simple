import {useEffect} from 'react';

interface ShortcutOptions {
  key: string;
  ctrlOrMeta?: boolean;
  ignoreWhenTyping?: boolean;
}

export function useKeyboardShortcut(options: ShortcutOptions, callback: (e: KeyboardEvent) => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (options.ctrlOrMeta) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === options.key.toLowerCase()) {
          e.preventDefault();
          callback(e);
        }
        return;
      }

      if (options.ignoreWhenTyping && isTyping) {
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === options.key) {
        e.preventDefault();
        callback(e);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [options.key, options.ctrlOrMeta, options.ignoreWhenTyping, callback]);
}
