export const sceneFragments = new Set([
  "#streamline-outreach",
  "#outreach-toolkit",
  "#other-workflows",
  "#workflow-assessment",
]);

// WebKit can wait for scripts before visiting a fragment that is already rendered.
export const SCENE_FRAGMENT_INIT = `(() => {
  const id = location.hash;
  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation?.type === "back_forward" || !${JSON.stringify([...sceneFragments])}.includes(id)) return;
  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  const alignIfStillAtTop = () => {
    requestAnimationFrame(() => {
      if (!controller.signal.aborted && location.hash === id && scrollY === 0) {
        document.getElementById(id.slice(1))?.scrollIntoView({ behavior: "instant" });
      }
    });
  };
  const cancel = () => {
    document.documentElement.dataset.outreachFragmentInterrupted = id;
    controller.abort();
  };
  addEventListener("wheel", cancel, options);
  addEventListener("touchmove", cancel, options);
  addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
      cancel();
    }
  }, options);
  addEventListener("outreach-scenes-ready", () => controller.abort(), options);
  addEventListener("pagehide", () => controller.abort(), options);
  if (document.readyState === "loading") {
    document.addEventListener("readystatechange", alignIfStillAtTop, { ...options, once: true });
  } else {
    alignIfStillAtTop();
  }
})();`;
