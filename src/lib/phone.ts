/** Tidies a phone number into international form. Nigerian numbers typed the local way (0803...) get +234. */
export const toInternational = (typed: string) =>
  typed
    .replace(/[\s().-]/g, "")
    .replace(/^00/, "+")
    .replace(/^(?:\+?2340?|0)(?=[789]\d{9}$)/, "+234");

export const PHONE_RE = /^\+[1-9]\d{6,14}$/;
