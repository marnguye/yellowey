import { CALENDAR_GESTURE as config } from "./calendarGestureConfig";

export function createClickSuppressor(element: HTMLElement) {
  let timer: number | undefined;

  function clear() {
    window.clearTimeout(timer);
    element.removeEventListener("click", stop, true);
  }

  function stop(event: MouseEvent) {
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
    timer = window.setTimeout(clear, config.clickSuppressionMs);
  }

  return { suppress, clear };
}
