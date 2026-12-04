---
sidebar_position: 4.5
title: eCPM Floors
---

# eCPM Floors

A placement can have up to **three ad units with different eCPM floors**: *high*, *medium* and
*standard*. You create the units in AdMob with the floors you want and list them in Remote
Config. Every load then tries **high first, then medium, then standard**, and uses the first
one that fills. High-value demand gets the first chance, and the standard unit is the safety net.

:::info[Added in 2.1.12 — Next-Gen line only]
Every format (interstitial, app open, rewarded, banner, native) and every `...ForPlacement` call
uses floors automatically. **No code change is needed**, and placements without floor keys behave
exactly as before. The legacy `1.4.x` line ignores the new keys and keeps using `adId`, so one
console entry still serves both lines.
:::

## Placement JSON

Add the floor keys next to the placement's existing `enable` and `adId`:

```json title="ad_configuration → internal_app_interstitial"
"internal_app_interstitial": {
  "enable": true,
  "adId_high":   "ca-app-pub-XXXX/111", "adId_high_enable":   true, "adId_high_extra_sec":   2,
  "adId_medium": "ca-app-pub-XXXX/222", "adId_medium_enable": true, "adId_medium_extra_sec": 0,
  "adId":        "ca-app-pub-XXXX/333", "adId_enable":        true, "adId_extra_sec":        0
}
```

| Key | Default | Meaning |
|---|---|---|
| `adId_high`, `adId_medium` | `""` | Extra floors tried **before** `adId`. `""` means the placement has no such floor |
| `adId` | — | The **standard** floor: the original single ad unit, tried last |
| `<floor>_enable` | `true` | Turns one floor off without deleting its ID (`adId_high_enable`, `adId_medium_enable`, `adId_enable`) |
| `<floor>_extra_sec` | `0` | Extra seconds for that floor, only on load-and-show calls that are nearly out of time — see [Time limits](#time-limits) |

Two block-level keys (next to `ads_enabled` and the pacing values) control the cooldown:

| Key | Default | Meaning |
|---|---|---|
| `floor_fail_limit` | `3` | Failures **in a row** before a high or medium floor is skipped for a while. `0` = never skip |
| `floor_cooldown_min` | `10` | Minutes a cooled-down floor is skipped. The standard floor is never skipped |

Rules for what counts as a floor:

- A floor needs a **well-formed ID** (it starts with `ca-app-pub-` and contains `/`) and its `_enable` must not be `false`. Anything else is left out, and the log says why (`not configured`, `disabled`, `invalid id`).
- The same ID listed twice in one placement counts once, at the highest tier it appears in.
- The placement is usable when `enable` is `true` **and at least one floor is left**. Turn every floor off and the placement is off.
- Keep `adId` filled even if you mostly rely on high and medium: the standard floor never cools down, so it is what keeps the placement alive.

## How a load runs

1. The SDK takes the placement's floors, highest first, and skips any floor that is cooling down.
2. It requests the first floor. If it **fills**, that ad is used and the later floors are not requested.
3. If it **fails**, the next floor is tried. Only when the **last** floor fails does your callback get `false`. A fall-through between floors is not visible to your code.
4. After a show, the next load starts from the top floor again.

### Time limits

- **Preloads** (`loadAd...`, the buffers that refill themselves) have no deadline: every floor is tried.
- **Load-and-show calls** (`loadAndShowAd...`, `showAd...` when nothing is preloaded, a splash app open ad with a timeout) have **one timeout for the whole waterfall**, not one per floor. The call's `timeoutMillis` covers all floors together.
- **Extra time.** When a floor is reached with **less than 3 seconds** left and it has `<floor>_extra_sec` set, the deadline is pushed out by that many seconds, once per floor. It is meant for the high floor, which usually answers slower.

### Use what's loaded

If a lower floor's ad is **already loaded**, it is shown. The SDK never throws it away to ask a higher floor again. An ad whose floor was removed or disabled by a newer config is **dropped, not shown** — except the splash app open ad (`app_open`), which is still shown once it loads so the splash never loses it.

### Cooldown

A high or medium floor that fails `floor_fail_limit` times in a row is skipped for `floor_cooldown_min` minutes, so users stop waiting on a floor that rarely fills. One fill resets its count. The cooldown is tracked **per ad unit, per app process**, and starts again after a restart. If nothing else is left (for example the standard floor is disabled and the others are cooling), the last floor is still tried, so a request is never dropped just because every floor is cooling.

## What changes in your code

Nothing is required. These calls behave a little differently or are new:

| Call | Behavior |
|---|---|
| `adMobManager.adIdFor(key)` | The **standard** `adId`; the first enabled floor when `adId` is empty |
| `adMobManager.adIdsFor(key)` | **New.** Every enabled floor's ad unit, highest first |
| `interstitialAdLoader.destroyForPlacement(key)` | **New.** Drops the placement's loaded ads and stops its preloads on every floor |
| `appOpenAdLoader.loadAppOpenAd(context, timeoutMillis) { }` | **New overload.** One deadline for the whole splash waterfall. The old `loadAppOpenAd(context)` waits for every floor with no deadline |
| Raw `adUnitId` calls | Stay **one standard floor**. Floors only apply to `...ForPlacement` calls |
| Resume ad loaded on return | Uses the `loadTimeoutMillis` from [`setResumeAdAutoPreload`](/xml-sdk/ad-formats/app-open-resume#resume-ad-options), plus any per-floor extra time |

A banner's size and extras are the same for every floor; only the ad unit changes.

## Analytics

Every ad event carries a new parameter, **`ad_floor`**: `high`, `medium` or `standard`. It is the floor of
the ad unit that event belongs to, and it is on revenue events too, so you can compare revenue by floor.
Register it as a GA4 custom dimension like the other ad parameters.

| Event | Meaning with floors |
|---|---|
| `ad_floor_failed` | One floor failed and a **lower floor is tried next**. Carries `ad_floor` and `error_code` |
| `ad_failed` | **Every** floor failed (or the call timed out) |
| `ad_loaded`, `ad_shown`, … | Carry the `ad_floor` that actually filled |

## Logcat

Filter on the tag `AdFloors`. Each load logs its walk, ending in a one-line summary of every tier:

```
internal_app_interstitial[high,standard]: trying [high] ca-app-pub-XXXX/111
internal_app_interstitial[high,standard]: [high] ca-app-pub-XXXX/111 failed (3) → next [standard] ca-app-pub-XXXX/333
internal_app_interstitial[high,standard]: using [standard] ca-app-pub-XXXX/333 — floors: high=failed (3) | medium=not configured | standard=LOADED
```

The summary also says `cooling down 8m` for a skipped floor and `disabled` or `invalid id` for one that
isn't in the chain. `logAdConfiguration` prints each placement's floors under its ad unit, with any extra time.

## Setting it up

1. In AdMob, create the extra ad units with the floors you want.
2. Add `adId_high` (and `adId_medium`) to the placement in the **debug** block first, with test-safe values.
3. Run a debug build and read the `AdFloors` lines: you should see each floor tried in order and the
   summary naming the one that filled.
4. To check the fall-through, put a well-formed ID that cannot fill in `adId_high`. You should see
   `ad_floor_failed`, then the standard floor filling, and after `floor_fail_limit` tries the high floor
   reported as `cooling down`.
5. Copy the keys to the release block with the live IDs, and give the high floor a little `adId_high_extra_sec` only if you see it timing out on load-and-show calls.

See [Troubleshooting](/xml-sdk/troubleshooting#a-higher-floor-never-fills-or-the-standard-floor-always-wins) when
a floor isn't behaving as expected.
