export const sceneFragments = new Set([
  "#streamline-outreach",
  "#outreach-toolkit",
  "#other-workflows",
  "#workflow-assessment",
]);

// A scroll gesture can occur while the server-rendered scenes are still on screen.
export const SCENE_FRAGMENT_INIT = `(() => {
  const id = location.hash;
  if (!${JSON.stringify([...sceneFragments])}.includes(id)) return;
  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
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
})();`;
