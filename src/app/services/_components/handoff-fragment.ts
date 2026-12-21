// WebKit can miss the first fragment scroll while the document is settling.
export const HANDOFF_FRAGMENT_INIT = `(() => {
  const hash = "#workflow-handoffs";
  const navigation = performance.getEntriesByType("navigation")[0];
  if (location.hash !== hash || navigation?.type === "back_forward") return;

  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  const cancel = () => controller.abort();

  for (const event of ["scroll", "wheel", "touchmove", "pointerdown", "hashchange", "pagehide"]) {
    addEventListener(event, cancel, options);
  }
  addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
      cancel();
    }
  }, options);

  const alignIfStillAtTop = () => requestAnimationFrame(() => {
    if (controller.signal.aborted) return;

    cancel();
    if (location.hash === hash && scrollY === 0) {
      document.getElementById("workflow-handoffs")?.scrollIntoView({ behavior: "instant" });
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("readystatechange", alignIfStillAtTop, { ...options, once: true });
  } else {
    alignIfStillAtTop();
  }
})();`;
