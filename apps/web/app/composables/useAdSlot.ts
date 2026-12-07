import type { Ref } from "vue";

/**
 * Drives one AdSense `<ins>` unit through its whole lifecycle, in the
 * component, with no global CSS involved:
 *
 * 1. The tag loads behind the consent trigger (`useScriptTriggerConsent`).
 * 2. The unit is pushed only once the tag is loaded AND the container is at
 *    least `minWidth` wide — fluid in-feed units are hard-rejected below
 *    250px ("Fluid responsive ads must be at least 250px wide:
 *    availableWidth=…"), so pushing into a too-narrow cell just burns the
 *    request. When `widen` is set, a too-narrow cell first widens itself
 *    (the component spans 2 grid columns) and re-measures once, instead of
 *    forcing that layout unconditionally.
 * 3. The fill outcome is read off the element itself: AdSense injects the
 *    creative iframe asynchronously AFTER stamping
 *    `data-adsbygoogle-status="done"`, and stamps
 *    `data-ad-status="unfilled"` on a no-fill. The MutationObserver collapses
 *    the block the moment the outcome is known; if the creative never lands
 *    within `fillTimeout`, the block collapses too — so the reserved height
 *    never outlives a plausible fill.
 */
export function useAdSlot(options: {
  /** AdSense publisher id (`ca-pub-…`). Empty = tag never loads. */
  client: string;
  /** Consent gate — the tag stays idle until this flips true. */
  consented: Ref<boolean>;
  /** Minimum container width at push time. Fluid units need 250. */
  minWidth?: number;
  /** Let the component widen its own grid cell when below `minWidth`. */
  widen?: boolean;
  /** Grace period after the push before an empty unit collapses. */
  fillTimeout?: number;
}) {
  type SlotStatus = "waiting" | "pushed" | "filled" | "collapsed";

  const ins = ref<HTMLElement | null>(null);
  const status = ref<SlotStatus>("waiting");
  /** True once the cell had to widen itself to meet `minWidth`. */
  const widened = ref(false);

  const script = useScriptGoogleAdsense({
    client: options.client,
    scriptOptions: {
      trigger: useScriptTriggerConsent({ consent: options.consented }),
    },
  });

  let pushed = false;
  let fillTimer: ReturnType<typeof setTimeout> | undefined;
  let pollTimer: ReturnType<typeof setInterval> | undefined;
  let observer: MutationObserver | undefined;

  function containerWidth() {
    return ins.value?.getBoundingClientRect().width ?? 0;
  }

  function finish(kind: Extract<SlotStatus, "filled" | "collapsed">) {
    observer?.disconnect();
    observer = undefined;
    if (fillTimer) clearTimeout(fillTimer);
    fillTimer = undefined;
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = undefined;
    status.value = kind;
  }

  // Read the fill outcome straight off the element: AdSense stamps
  // `data-ad-status="filled" | "unfilled"` once the request resolves. Do NOT
  // use child elements as a fill signal: AdSense injects a placeholder iframe
  // host immediately on push (before it knows the fill outcome), so a
  // child/iframe check declares the slot "filled" before the `unfilled`
  // stamp that should collapse it ever lands. If no stamp ever arrives, the
  // fillTimeout fallback below collapses anyway.
  //
  // In dev, ads can never fill (localhost) and every unit ends `unfilled` —
  // that is expected, and the reserved "Publicité" placeholder block is
  // exactly what gets validated at each viewport. So in dev the collapse
  // paths are skipped: the area stays visible for inspection.
  function check() {
    const el = ins.value;
    if (!el) return;
    if (el.dataset.adStatus === "filled") return finish("filled");
    if (!import.meta.dev && el.dataset.adStatus === "unfilled") {
      return finish("collapsed");
    }
  }

  function watchFill() {
    // AdSense can stamp `unfilled` SYNCHRONOUSLY during the push (no-fill on
    // localhost is common), i.e. before the observer below is attached — so
    // check immediately, then keep watching via observer AND a short poll.
    // The observer alone misses the synchronous case; the poll alone is
    // coarser than needed for the creative case.
    check();
    const el = ins.value;
    if (!el) return;
    observer = new MutationObserver(check);
    observer.observe(el, { attributes: true, childList: true, subtree: true });
    if (import.meta.dev) return;
    pollTimer = setInterval(check, 500);
    fillTimer = setTimeout(() => {
      if (el.dataset.adStatus !== "filled") finish("collapsed");
    }, options.fillTimeout ?? 12_000);
  }

  async function attemptPush() {
    if (pushed || !import.meta.client || !ins.value) return;
    const min = options.minWidth ?? 0;
    if (containerWidth() < min) {
      // Width 0 is usually "not laid out yet", not "too narrow". Wait one
      // frame and re-measure; do NOT span extra grid columns — the recipe
      // slot must stay 1 cell. If it is still under min (tiny column), the
      // resize listener retries later.
      if (containerWidth() === 0) {
        await nextTick();
        if (containerWidth() < min) return;
      }
      else if (!options.widen || widened.value) {
        return;
      }
      else {
        widened.value = true;
        await nextTick();
        if (containerWidth() < min) return;
      }
    }
    pushed = true;
    status.value = "pushed";
    window.adsbygoogle = window.adsbygoogle || [];
    window.adsbygoogle.push({});
    watchFill();
  }

  function tryPush() {
    if (script.status.value === "loaded") attemptPush();
    else script.onLoaded(attemptPush);
  }

  // A layout that is too narrow at push time may widen later (viewport
  // resize, filter disclosure, fonts). Retry until pushed.
  function onResize() {
    if (!pushed) attemptPush();
  }

  onMounted(() => {
    tryPush();
    window.addEventListener("resize", onResize);
  });

  // Consent granted after mount: wait a tick so the v-if wrapper has mounted
  // the <ins> before measuring/pushing.
  watch(options.consented, (granted) => {
    if (granted) nextTick(tryPush);
  });

  onBeforeUnmount(() => {
    window.removeEventListener("resize", onResize);
    observer?.disconnect();
    if (fillTimer) clearTimeout(fillTimer);
    if (pollTimer) clearInterval(pollTimer);
  });

  return { ins, status, widened };
}
