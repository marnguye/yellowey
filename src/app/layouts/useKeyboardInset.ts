import { useEffect } from "react";

const MINIMUM_KEYBOARD_HEIGHT = 40;

export function useKeyboardInset() {
  useEffect(() => {
    const viewport = window.visualViewport;

    if (!viewport) {
      return;
    }

    const root = document.documentElement;

    function update() {
      const hidden = window.innerHeight - viewport!.height;
      const open = hidden > MINIMUM_KEYBOARD_HEIGHT && viewport!.scale === 1;

      root.style.setProperty("--keyboard-inset", `${open ? hidden : 0}px`);
      root.toggleAttribute("data-keyboard-open", open);

      if (open) {
        window.scrollTo(0, 0);
      }
    }

    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);

    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty("--keyboard-inset");
      root.removeAttribute("data-keyboard-open");
    };
  }, []);
}
