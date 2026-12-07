/**
 * A touch that leaves the pause card swaps the screen on pointerdown, and the
 * browser then hit-tests the rest of that gesture against the hangar.
 * Overlay buttons act on click so the swap waits until the finger lifts.
 * This module is the safety net: one trailing click is swallowed, and hangar
 * pointer actions ignore a quick second tap.
 */

export const TRAILING_CLICK_MS = 400;
export const HANGAR_POINTER_GUARD_MS = 350;

export type ClickLike = {
  stopPropagation(): void;
  preventDefault(): void;
};

export type ClickHost = {
  addEventListener(
    type: "click",
    listener: (event: ClickLike) => void,
    options: { capture: true; once: true },
  ): void;
  removeEventListener(type: "click", listener: (event: ClickLike) => void, capture: boolean): void;
};

export type HullPickSource = "pointerdown" | "click";

export type HullPickDecision = {
  pick: boolean;
  pointerDownPending: boolean;
};

/**
 * Pointer taps select a hull on pointerdown. The click from that same tap must
 * not select again, including when a browser reports detail 0 for touch.
 * Keyboard Enter/Space is a click with detail 0 and no preceding pointerdown.
 * While the post-swap guard is closed, pointerdown does not select.
 */
export function hullPickAction(
  source: HullPickSource,
  detail: number,
  pointerDownPending: boolean,
  pointerAllowed: boolean,
): HullPickDecision {
  if (source === "pointerdown") {
    if (!pointerAllowed) return { pick: false, pointerDownPending: false };
    return { pick: true, pointerDownPending: true };
  }
  if (pointerDownPending) return { pick: false, pointerDownPending: false };
  return { pick: detail === 0, pointerDownPending: false };
}

/** Keyboard activation always counts. A pointer click waits out the guard. */
export function guardedClickAllowed(detail: number, pointerAllowed: boolean): boolean {
  return detail === 0 || pointerAllowed;
}

/**
 * A pointer tap launches on pointerdown. The click from that tap must not
 * launch again. Keyboard Enter is a click with detail 0 and no pointerdown.
 * Both paths wait out the post-hangar pointer guard, and a disabled button
 * does not launch.
 */
export function launchAction(
  source: HullPickSource,
  detail: number,
  pointerDownPending: boolean,
  ready: boolean,
  pointerAllowed: boolean,
): HullPickDecision {
  if (source === "pointerdown") {
    if (!ready || !pointerAllowed) return { pick: false, pointerDownPending: false };
    return { pick: true, pointerDownPending: true };
  }
  if (pointerDownPending) return { pick: false, pointerDownPending: false };
  if (!ready || !pointerAllowed) return { pick: false, pointerDownPending: false };
  return { pick: detail === 0, pointerDownPending: false };
}

export function createTapLock(
  schedule: (fn: () => void, ms: number) => void = (fn, ms) => {
    setTimeout(fn, ms);
  },
) {
  let blockedUntil = 0;

  return {
    arm(host: ClickHost, now = Date.now()) {
      const eat = (event: ClickLike) => {
        event.stopPropagation();
        event.preventDefault();
      };
      host.addEventListener("click", eat, { capture: true, once: true });
      schedule(() => {
        host.removeEventListener("click", eat, true);
      }, TRAILING_CLICK_MS);
      blockedUntil = now + HANGAR_POINTER_GUARD_MS;
    },
    pointerAllowed(now = Date.now()) {
      return now >= blockedUntil;
    },
  };
}

const hangarEntryLock = createTapLock();

function clickHost(host: Window): ClickHost {
  return {
    addEventListener(type, listener, options) {
      host.addEventListener(type, listener, options);
    },
    removeEventListener(type, listener, capture) {
      host.removeEventListener(type, listener, capture);
    },
  };
}

/** Call before the hangar DOM replaces the screen under the finger. */
export function armHangarEntryGuard(now = Date.now(), host: ClickHost = clickHost(window)): void {
  hangarEntryLock.arm(host, now);
}

export function hangarPointerAllowed(now = Date.now()): boolean {
  return hangarEntryLock.pointerAllowed(now);
}
