import { CALENDAR_GESTURE as config } from "./calendarGestureConfig";

export function createClickSuppressor(element: HTMLElement) {
  let timer: number | undefined;

  function clear() {
    window.clearTimeout(timer);
    element.removeEventListener("click", stop, true);
    element.removeEventListener("auxclick", stop, true);
  }

  function stop(event: MouseEvent) {
    if (event.type === "auxclick" && event.button !== 1) return;
    if (event.detail === 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    clear();
  }

  function suppress() {
    clear();
    element.addEventListener("click", stop, true);
    element.addEventListener("auxclick", stop, true);
    timer = window.setTimeout(clear, config.clickSuppressionMs);
  }

  function suppressAuxClick() {
    clear();
    element.addEventListener("auxclick", stop, true);
    timer = window.setTimeout(clear, config.clickSuppressionMs);
  }

  return { suppress, suppressAuxClick, clear };
}
