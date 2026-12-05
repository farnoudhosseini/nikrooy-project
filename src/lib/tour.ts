// farnoudhosseini */ The panel tour can be started from any page. Chrome on the panel home opens it on the spot;
// any other route stores a one-shot request and the tour opens as soon as it reaches its home page.
export const TOUR_OPT_OUT_KEY = "sims-tour-opt-out";
export const TOUR_OPEN_EVENT = "sims:tour:open";
const REQUEST_KEY = "sims-tour-request";

export function requestProductTour() {
  try {
    window.sessionStorage.setItem(REQUEST_KEY, "1");
  } catch {
    // farnoudhosseini */ Storage can be blocked; the tour then simply relies on the open event.
  }
}

export function takeTourRequest() {
  try {
    const requested = window.sessionStorage.getItem(REQUEST_KEY) === "1";
    if (requested) window.sessionStorage.removeItem(REQUEST_KEY);
    return requested;
  } catch {
    return false;
  }
}

export function openProductTourNow() {
  window.dispatchEvent(new Event(TOUR_OPEN_EVENT));
}
