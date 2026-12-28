// Shared by both runner modes so visible automation remains observable.
const NDD_CHARACTER_INTERVAL_MS = 80;
const NDD_POST_CLICK_DELAY_MS = 500;
const NDD_POST_NAVIGATION_DELAY_MS = 600;

const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  if (signal?.aborted) return reject(new Error("NDD_TEST_STOPPED"));
  const timer = window.setTimeout(() => {
    signal?.removeEventListener("abort", abort);
    resolve();
  }, ms);
  const abort = () => {
    window.clearTimeout(timer);
    reject(new Error("NDD_TEST_STOPPED"));
  };
  signal?.addEventListener("abort", abort, { once: true });
});

export async function nddNavigate(path: string, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw new Error("NDD_TEST_STOPPED");
  window.dispatchEvent(new CustomEvent("dailynova:ndd-navigate", { detail: { path } }));
  const started = Date.now();
  while (window.location.pathname !== path && Date.now() - started < 5000) {
    if (signal?.aborted) throw new Error("NDD_TEST_STOPPED");
    await wait(40, signal);
  }
  if (window.location.pathname !== path) throw new Error(`NDD_NAVIGATION_TIMEOUT:${path}`);
  await wait(NDD_POST_NAVIGATION_DELAY_MS, signal);
}

export async function nddWaitFor<T extends Element>(
  selector: string,
  signal?: AbortSignal,
  timeoutMs = 5000,
): Promise<T> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (signal?.aborted) throw new Error("NDD_TEST_STOPPED");
    const element = document.querySelector<T>(selector);
    if (element) return element;
    await wait(80, signal);
  }
  throw new Error(`NDD_UI_ELEMENT_NOT_FOUND:${selector}`);
}

export async function nddTypeInto(
  selector: string,
  value: string,
  signal?: AbortSignal,
): Promise<void> {
  const element = await nddWaitFor<HTMLInputElement | HTMLTextAreaElement>(selector, signal);
  element.focus();
  const prototype = element instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  if (!setter) throw new Error("NDD_INPUT_SETTER_UNAVAILABLE");
  setter.call(element, "");
  element.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }));
  for (const character of value) {
    if (signal?.aborted) throw new Error("NDD_TEST_STOPPED");
    setter.call(element, element.value + character);
    element.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: character }));
    await wait(NDD_CHARACTER_INTERVAL_MS, signal);
  }
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

export async function nddClick(selector: string, signal?: AbortSignal): Promise<void> {
  const element = await nddWaitFor<HTMLElement>(selector, signal);
  if (element instanceof HTMLButtonElement && element.disabled) throw new Error("NDD_BUTTON_DISABLED");
  element.click();
  await wait(NDD_POST_CLICK_DELAY_MS, signal);
}

export async function nddWaitForText(text: string, signal?: AbortSignal, timeoutMs = 5000): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (signal?.aborted) throw new Error("NDD_TEST_STOPPED");
    if (document.body.innerText.includes(text)) return;
    await wait(80, signal);
  }
  throw new Error(`NDD_TEXT_NOT_FOUND:${text}`);
}

export async function nddReturnToRunner(signal?: AbortSignal): Promise<void> {
  await nddNavigate("/__developer/diagnostics", signal);
  // Wait for the progress element to be in the DOM before returning.
  // NddDiagnosticsHost must re-render with the restored session before the
  // Playwright assertion that checks ndd-progress can succeed.
  await nddWaitFor('[data-testid="ndd-progress"]', signal, 10_000);
}

export async function nddTypeIntoEditable(selector: string, value: string, signal?: AbortSignal): Promise<void> {
  const element = await nddWaitFor<HTMLElement>(selector, signal);
  if (!element.isContentEditable) throw new Error("NDD_ELEMENT_NOT_EDITABLE");
  element.focus();
  element.textContent = "";
  element.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }));
  for (const character of value) {
    if (signal?.aborted) throw new Error("NDD_TEST_STOPPED");
    element.textContent = (element.textContent || "") + character;
    element.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: character }));
    await wait(NDD_CHARACTER_INTERVAL_MS, signal);
  }
}

export async function nddClickButtonText(label: string, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw new Error("NDD_TEST_STOPPED");
  const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button"))
    .find((item) => item.innerText.trim() === label);
  if (!button) throw new Error(`NDD_BUTTON_NOT_FOUND:${label}`);
  if (button.disabled) throw new Error("NDD_BUTTON_DISABLED");
  button.click();
  await wait(NDD_POST_CLICK_DELAY_MS, signal);
}

export async function nddClickTabText(label: string, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw new Error("NDD_TEST_STOPPED");
  const candidates = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"], button, [data-value]'));
  const normalized = (item: HTMLElement) => [
    item.innerText,
    item.textContent,
    item.getAttribute("aria-label"),
    item.getAttribute("data-value"),
  ].filter((value): value is string => Boolean(value))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  const tab = candidates.find((item) => {
    const text = normalized(item);
    return text === label || text.startsWith(label + " ");
  });
  if (!tab) {
    const available = candidates.map(normalized).filter(Boolean).slice(0, 12).join("|");
    throw new Error(`NDD_TAB_NOT_FOUND:${label}:AVAILABLE=${available || "none"}`);
  }
  if (tab instanceof HTMLButtonElement && tab.disabled) throw new Error("NDD_TAB_DISABLED");
  if (tab.getAttribute("aria-disabled") === "true") throw new Error("NDD_TAB_DISABLED");
  tab.click();
  await wait(NDD_POST_CLICK_DELAY_MS, signal);
}
