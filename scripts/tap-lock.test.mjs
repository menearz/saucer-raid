import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  HANGAR_POINTER_GUARD_MS,
  TRAILING_CLICK_MS,
  createTapLock,
  guardedClickAllowed,
  hullPickAction,
  launchAction,
} from "../src/game/tap-lock.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HUD = readFileSync(join(ROOT, "src/components/game/SaucerRaid.tsx"), "utf8");

function sliceBetween(source, startMark, endMark) {
  const start = source.indexOf(startMark);
  const end = source.indexOf(endMark, start + startMark.length);
  assert.ok(start >= 0 && end > start, `missing slice ${startMark} … ${endMark}`);
  return source.slice(start, end);
}

function createHost() {
  /** @type {{ fn: (event: { stopPropagation(): void; preventDefault(): void }) => void; once: boolean }[]} */
  let caps = [];
  return {
    bubbleCount: 0,
    addEventListener(_type, fn, options) {
      assert.equal(options.capture, true);
      assert.equal(options.once, true);
      caps.push({ fn, once: options.once });
    },
    removeEventListener(_type, fn, capture) {
      assert.equal(capture, true);
      caps = caps.filter((entry) => entry.fn !== fn);
    },
    listenerCount() {
      return caps.length;
    },
    dispatch() {
      const event = {
        defaultPrevented: false,
        stopped: false,
        stopPropagation() {
          this.stopped = true;
        },
        preventDefault() {
          this.defaultPrevented = true;
        },
      };
      for (const entry of [...caps]) {
        entry.fn(event);
        if (entry.once) caps = caps.filter((item) => item !== entry);
        if (event.stopped) break;
      }
      if (!event.stopped) this.bubbleCount += 1;
      return event;
    },
  };
}

test("entering the hangar swallows one trailing click and ignores pointer hits for 350ms", () => {
  /** @type {{ fn: () => void; ms: number }[]} */
  const timers = [];
  const lock = createTapLock((fn, ms) => {
    timers.push({ fn, ms });
  });
  const host = createHost();
  lock.arm(host, 1_000);

  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, TRAILING_CLICK_MS);
  assert.equal(TRAILING_CLICK_MS, 400);
  assert.equal(HANGAR_POINTER_GUARD_MS, 350);
  assert.equal(lock.pointerAllowed(1_000), false);
  assert.equal(lock.pointerAllowed(1_349), false);
  assert.equal(lock.pointerAllowed(1_350), true);
  assert.equal(host.listenerCount(), 1);

  const eaten = host.dispatch();
  assert.equal(eaten.defaultPrevented, true);
  assert.equal(eaten.stopped, true);
  assert.equal(host.bubbleCount, 0);
  assert.equal(host.listenerCount(), 0);

  const next = host.dispatch();
  assert.equal(next.defaultPrevented, false);
  assert.equal(next.stopped, false);
  assert.equal(host.bubbleCount, 1);

  timers[0].fn();
  assert.equal(host.listenerCount(), 0);
});

test("the click listener is removed after 400ms when no trailing click arrives", () => {
  /** @type {{ fn: () => void; ms: number }[]} */
  const timers = [];
  const lock = createTapLock((fn, ms) => {
    timers.push({ fn, ms });
  });
  const host = createHost();
  lock.arm(host, 0);
  assert.equal(host.listenerCount(), 1);
  timers[0].fn();
  assert.equal(host.listenerCount(), 0);
  const event = host.dispatch();
  assert.equal(event.defaultPrevented, false);
  assert.equal(host.bubbleCount, 1);
});

test("a pointer tap selects a hull once; keyboard Enter still selects", () => {
  let pending = false;
  let picks = 0;
  const apply = (source, detail, allowed) => {
    const decision = hullPickAction(source, detail, pending, allowed);
    pending = decision.pointerDownPending;
    if (decision.pick) picks += 1;
    return decision;
  };

  apply("pointerdown", 1, true);
  apply("click", 1, true);
  assert.equal(picks, 1, "pointerdown plus the click from that tap select once");

  picks = 0;
  pending = false;
  apply("pointerdown", 1, true);
  apply("click", 0, true);
  assert.equal(picks, 1, "a touch click reported as detail 0 does not select again");

  picks = 0;
  pending = false;
  const key = apply("click", 0, true);
  assert.equal(key.pick, true);
  assert.equal(picks, 1, "keyboard Enter/Space is a click with detail 0");

  picks = 0;
  pending = false;
  apply("click", 1, true);
  assert.equal(picks, 0, "a stray pointer click does not select");

  picks = 0;
  pending = false;
  apply("pointerdown", 1, false);
  apply("click", 1, false);
  assert.equal(picks, 0, "pointer input is ignored while the hangar guard is closed");
  apply("click", 0, false);
  assert.equal(picks, 1, "keyboard selection still works during the guard");
});

test("Launch starts once from a pointer tap, and Enter still starts through the guard", () => {
  let pending = false;
  let launches = 0;
  const apply = (source, detail, ready, allowed) => {
    const decision = launchAction(source, detail, pending, ready, allowed);
    pending = decision.pointerDownPending;
    if (decision.pick) launches += 1;
    return decision;
  };

  apply("pointerdown", 1, true, true);
  apply("click", 1, true, true);
  assert.equal(launches, 1, "pointerdown plus its click launch once");

  launches = 0;
  pending = false;
  apply("pointerdown", 1, true, true);
  apply("click", 0, true, true);
  assert.equal(launches, 1, "a touch click reported as detail 0 does not launch again");

  launches = 0;
  pending = false;
  apply("click", 0, true, true);
  assert.equal(launches, 1, "keyboard Enter is a click with detail 0");

  launches = 0;
  pending = false;
  apply("click", 1, true, true);
  assert.equal(launches, 0, "a stray pointer click does not launch");

  launches = 0;
  pending = false;
  apply("pointerdown", 1, true, false);
  apply("click", 0, true, false);
  assert.equal(launches, 0, "pointer and keyboard both wait out the hangar guard");

  launches = 0;
  pending = false;
  apply("click", 0, false, true);
  apply("pointerdown", 1, false, true);
  assert.equal(launches, 0, "a button that is still loading does not launch");
});

test("How to play ignores a pointer click during the guard and still opens from the keyboard", () => {
  assert.equal(guardedClickAllowed(1, false), false);
  assert.equal(guardedClickAllowed(0, false), true);
  assert.equal(guardedClickAllowed(1, true), true);
});

test("pause and upgrade Hangar arm the guard, and overlay buttons act on click", () => {
  const toTitle = sliceBetween(HUD, "const toTitle", "const toggleMute");
  const arm = toTitle.indexOf("armHangarEntryGuard()");
  const swap = toTitle.indexOf("handle.toHangar()");
  assert.ok(arm >= 0 && swap > arm, "the guard is armed before the hangar swap");

  const pause = sliceBetween(HUD, 'hud.phase === "paused"', 'hud.phase === "upgrade"');
  assert.match(pause, /<Ghost onClick=\{toTitle\}>\{t\("hangar"\)\}<\/Ghost>/);
  const bay = sliceBetween(HUD, "function UpgradeBay", "function TouchLayer");
  assert.match(bay, /<Ghost onClick=\{onHangar\}>\{t\("hangar"\)\}<\/Ghost>/);

  const primary = sliceBetween(HUD, "function Primary", "function openIdea");
  const ghost = HUD.slice(HUD.indexOf("function Ghost"));
  for (const body of [primary, ghost]) {
    assert.match(body, /onClick=\{\(e\) =>/);
    assert.doesNotMatch(body, /onPointerDown/);
    assert.match(body, /e\.stopPropagation\(\)/);
    assert.match(body, /onClick\(\)/);
  }

  const launch = sliceBetween(HUD, "function LaunchButton", "type NetStatus");
  assert.match(launch, /launchAction\(\s*"pointerdown"/);
  assert.match(launch, /launchAction\(\s*"click"/);
  assert.match(launch, /hangarPointerAllowed\(\)/);
  assert.match(launch, /e\.detail/);
  assert.match(launch, /e\.code !== "Space"/);

  const thumbs = sliceBetween(HUD, "function HangarPreview", "function HangarInfo");
  assert.match(thumbs, /hullPickAction\(\s*"pointerdown"/);
  assert.match(thumbs, /hullPickAction\(\s*"click"/);
  assert.match(thumbs, /if \(decision\.pick\) pickCraft\(c\.id\)/);
  assert.match(thumbs, /e\.code !== "Space"/);
  assert.match(thumbs, /pickCraft\(c\.id\)/);

  const howTo = sliceBetween(HUD, "function HowToPlayButton", "function HowToPlayPanel");
  assert.match(howTo, /guardedClickAllowed\(e\.detail, hangarPointerAllowed\(\)\)/);

  const overlay = sliceBetween(HUD, "function Overlay", "function Primary");
  assert.match(overlay, /\[touch-action:manipulation\]/);
  assert.match(
    HUD,
    /const cluster = "w-fit rounded-lg bg-black\/55 px-2 py-1 backdrop-blur-\[2px\]"/,
  );
});
