import { t } from "../../web/i18n.js";

// One native ad at the bottom of a list window ("이어 읽기", "열린 문서"), plan 0-3 (A안).
// The page only reserves an empty slot; the Android plugin draws the real ad view over it.
// `ads` is platform.ads (Android only). Without it, or when no ad is loaded (offline, opened
// from another app, consent not given), nothing is added — no empty box.
const MIN_VIEWPORT_HEIGHT = 480;
let current = null;
let listening = false;

function cssColor(value, fallback) {
  const probe = document.createElement("span");
  probe.style.color = fallback;
  if (value) probe.style.color = value;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

function themeColors() {
  const style = getComputedStyle(document.body);
  const value = name => style.getPropertyValue(name).trim();
  return {
    background: cssColor(value("--surface"), "#ffffff"),
    text: cssColor(value("--text"), "#202327"),
    muted: cssColor(value("--muted"), "#666a70"),
    accent: cssColor(value("--accent"), "#1d4ed8"),
    line: cssColor(value("--line"), "#dddfe2")
  };
}

export function removeNativeAd() {
  const ad = current;
  current = null;
  ad?.dispose();
}

// host: the list window. isOpen: whether it is still showing when the ad answer comes back.
export async function mountNativeAd(ads, host, { isOpen = () => true } = {}) {
  removeNativeAd();
  if (!ads || window.innerHeight < MIN_VIEWPORT_HEIGHT) return;
  if (!listening && ads.onChange) {
    listening = true;
    ads.onChange(({ available }) => { if (!available) removeNativeAd(); });
  }
  let cancelled = false;
  const pending = { dispose() { cancelled = true; } };
  current = pending;
  const status = await ads.status();
  if (cancelled || !status?.available || !isOpen() || !host.isConnected) {
    if (current === pending) current = null;
    return;
  }

  host.classList.add("has-native-ad");
  const slot = document.createElement("div");
  slot.className = "native-ad-slot";
  slot.setAttribute("aria-hidden", "true");
  host.append(slot);

  let frame = 0;
  let last = "";
  const place = () => {
    frame = 0;
    if (cancelled) return;
    const box = slot.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return;
    const key = [box.left, box.top, box.width, box.height].map(Math.round).join(",");
    if (key === last) return;
    last = key;
    void ads.show({ x: box.left, y: box.top, width: box.width, height: box.height, label: t("ads.label"), colors: themeColors() })
      .then(shown => { if (!shown && !cancelled) dispose(); });
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(place); };
  const observer = new ResizeObserver(schedule);
  observer.observe(slot);
  observer.observe(host);
  window.addEventListener("resize", schedule);
  host.addEventListener("animationend", schedule);
  // Follow the sheet's opening animation, then rely on the observers.
  const until = performance.now() + 450;
  const follow = () => {
    if (cancelled) return;
    place();
    if (performance.now() < until) requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);

  function dispose() {
    if (current === handle) current = null;
    cancelled = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("resize", schedule);
    host.removeEventListener("animationend", schedule);
    slot.remove();
    host.classList.remove("has-native-ad");
    void ads.hide();
  }
  const handle = { dispose };
  if (current === pending) current = handle;
  else dispose();
}
