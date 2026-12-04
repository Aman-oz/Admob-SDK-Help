---
sidebar_position: 4
title: Remote Config
---

# Remote Config

Ads, pacing and in-app updates are driven by **one Firebase Remote Config JSON
parameter**, `ad_configuration`, or — since `2.1.12` — by [four smaller
parameters](#split-parameters-four-smaller-jsons) that hold the same content. It carries separate `debug_ad_configuration` and
`release_ad_configuration` blocks — the block used is picked by the `isDebug`
flag you pass at init (your app's `BuildConfig.DEBUG`), so **apps never swap
IDs manually**. Each block holds:

- **~28 placement objects** — `{ "enable": boolean, "adId": string, "points": [string] }` (keys defined in `AdPlacementKeys`; `points` is optional — see [Per-point control](#per-point-control)). Each can also carry up to three ad units with different eCPM floors — see [eCPM Floors](/xml-sdk/ecpm-floors)
- **Pacing** — `ads_enabled`, `native_ad_refresh_time`, `banner_ad_refresh_time`, `interstitial_count`, `interstitial_delay_min_sec`, `interstitial_delay_max_sec`, `resume_delay_sec`
- **Floor cooldown** — `floor_fail_limit`, `floor_cooldown_min` — see [eCPM Floors](/xml-sdk/ecpm-floors#placement-json)
- **Premium slot** — `inter_premium_every_n`, `inter_premium_on_ad_fail`, `inter_premium_max_per_session`: open your premium screen in place of some interstitials — see [Frequency & Premium Controls](/xml-sdk/frequency-premium-controls#premium-screen-in-place-of-an-interstitial)
- **In-app update** — `app_update_type` (`0` flexible, `1` immediate, anything else none) — see [In-App Updates](/xml-sdk/app-update)
- **`native_ad_design`** — light/dark color palettes, with per-placement overrides

Screen-to-screen navigation is a **second, separate parameter**,
`app_navigation_configuration` — see
[Navigation Configuration](/xml-sdk/navigation-configuration). It rides the same
Firebase fetch.

The maintained JSON template lives at the SDK repo root,
`remote_config_ad_configuration.json`. The same schema (with Google test IDs)
ships bundled inside the library at `assets/ads_remote_config_defaults.json`,
so ads work **offline, before the first fetch, and even without Firebase
configured at all**.

## Sample `ad_configuration` JSON

This is the maintained template, `remote_config_ad_configuration.json` at the
root of the SDK repo — paste it as-is into Firebase Remote Config (key
`ad_configuration`, type **JSON**), then replace the test IDs in
`release_ad_configuration` with your live unit IDs. `debug_ad_configuration`
and `release_ad_configuration` are structurally identical — every placement
key documented in `AdPlacementKeys`, plus pacing and `native_ad_design`:

<details>
<summary>Full <code>ad_configuration</code> JSON (both environment blocks)</summary>

```json title="remote_config_ad_configuration.json"
{
    "config_version": 1,
    "debug_ad_configuration": {
        "app_open": { "enable": true, "adId": "ca-app-pub-3940256099942544/9257395921" },
        "app_open_resume": { "enable": true, "adId": "ca-app-pub-3940256099942544/9257395921" },
        "splash_interstitial": { "enable": true, "adId": "ca-app-pub-3940256099942544/1033173712" },
        "internal_app_interstitial": {
            "enable": true,
            "adId": "ca-app-pub-3940256099942544/1033173712",
            "_help_points": "Optional: call-site tokens (from the 'point' argument) that are BLOCKED for this placement while `enable` stays true elsewhere. Tokens are normalized (trim + lowercase). Omit 'points' entirely for the old, ungated behavior.",
            "points": ["settings"]
        },
        "language_interstitial": { "enable": true, "adId": "ca-app-pub-3940256099942544/1033173712" },
        "onboarding_interstitial": { "enable": true, "adId": "ca-app-pub-3940256099942544/1033173712" },
        "premium_close_interstitial": { "enable": true, "adId": "ca-app-pub-3940256099942544/1033173712" },
        "backpress_interstitial": { "enable": true, "adId": "ca-app-pub-3940256099942544/1033173712" },
        "resume_app_interstitial": { "enable": true, "adId": "ca-app-pub-3940256099942544/1033173712" },
        "splash_native": { "enable": true, "adId": "ca-app-pub-3940256099942544/2247696110" },
        "language_native": { "enable": true, "adId": "ca-app-pub-3940256099942544/2247696110" },
        "onboarding_native": { "enable": true, "adId": "ca-app-pub-3940256099942544/2247696110" },
        "home_native": { "enable": true, "adId": "ca-app-pub-3940256099942544/2247696110" },
        "internal_app_native": { "enable": true, "adId": "ca-app-pub-3940256099942544/2247696110" },
        "exit_app_native": { "enable": true, "adId": "ca-app-pub-3940256099942544/2247696110" },
        "list_items_native": { "enable": true, "adId": "ca-app-pub-3940256099942544/2247696110" },
        "full_screen_native": { "enable": true, "adId": "ca-app-pub-3940256099942544/2247696110" },
        "splash_banner": { "enable": true, "adId": "ca-app-pub-3940256099942544/6300978111" },
        "language_banner": { "enable": true, "adId": "ca-app-pub-3940256099942544/6300978111" },
        "onboarding_banner": { "enable": true, "adId": "ca-app-pub-3940256099942544/6300978111" },
        "home_banner": { "enable": true, "adId": "ca-app-pub-3940256099942544/6300978111" },
        "internal_app_banner": { "enable": true, "adId": "ca-app-pub-3940256099942544/6300978111" },
        "collapsible_banner": { "enable": true, "adId": "ca-app-pub-3940256099942544/6300978111" },
        "list_items_banner": { "enable": true, "adId": "ca-app-pub-3940256099942544/6300978111" },
        "exit_app_banner": { "enable": true, "adId": "ca-app-pub-3940256099942544/6300978111" },
        "premium_item_rewarded_video": { "enable": true, "adId": "ca-app-pub-3940256099942544/5224354917" },
        "premium_item_rewarded_interstitial": { "enable": true, "adId": "ca-app-pub-3940256099942544/5354046379" },
        "on_action_rewarded_video": { "enable": true, "adId": "ca-app-pub-3940256099942544/5224354917" },
        "on_action_rewarded_interstitial": { "enable": true, "adId": "ca-app-pub-3940256099942544/5354046379" },
        "ads_enabled": true,
        "native_ad_refresh_time": 15,
        "banner_ad_refresh_time": 15,
        "interstitial_count": 1,
        "interstitial_delay_min_sec": 10,
        "interstitial_delay_max_sec": 30,
        "inter_premium_every_n": 0,
        "inter_premium_on_ad_fail": false,
        "inter_premium_max_per_session": 2,
        "floor_fail_limit": 3,
        "floor_cooldown_min": 10,
        "resume_delay_sec": 5,
        "_help_app_update_type": "In-app update (Google Play): 0 = FLEXIBLE (background download, user keeps using the app) | 1 = IMMEDIATE (full-screen blocking update) | any other value, or omit the key = NO update. Independent of ads_enabled.",
        "app_update_type": -1,
        "native_ad_design": {
            "default": {
                "light": {
                    "cta_button_color": "#486AEC", "background_color": "#E9EDFB", "cta_text_color": "#FFFFFF",
                    "heading_color": "#000000", "description_color": "#111111", "corner_radius_dp": 12,
                    "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF"
                },
                "dark": {
                    "cta_button_color": "#486AEC", "background_color": "#1C1C24", "cta_text_color": "#FFFFFF",
                    "heading_color": "#FFFFFF", "description_color": "#E0E0E0", "corner_radius_dp": 12,
                    "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF"
                }
            },
            "overrides": {
                "splash_native": { "light": { "cta_button_color": "#486AEC", "background_color": "#E9EDFB", "cta_text_color": "#FFFFFF", "heading_color": "#000000", "description_color": "#111111", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" }, "dark": { "cta_button_color": "#486AEC", "background_color": "#1C1C24", "cta_text_color": "#FFFFFF", "heading_color": "#FFFFFF", "description_color": "#E0E0E0", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" } },
                "language_native": { "light": { "cta_button_color": "#486AEC", "background_color": "#E9EDFB", "cta_text_color": "#FFFFFF", "heading_color": "#000000", "description_color": "#111111", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" }, "dark": { "cta_button_color": "#486AEC", "background_color": "#1C1C24", "cta_text_color": "#FFFFFF", "heading_color": "#FFFFFF", "description_color": "#E0E0E0", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" } },
                "onboarding_native": { "light": { "cta_button_color": "#486AEC", "background_color": "#E9EDFB", "cta_text_color": "#FFFFFF", "heading_color": "#000000", "description_color": "#111111", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" }, "dark": { "cta_button_color": "#486AEC", "background_color": "#1C1C24", "cta_text_color": "#FFFFFF", "heading_color": "#FFFFFF", "description_color": "#E0E0E0", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" } },
                "home_native": { "light": { "cta_button_color": "#486AEC", "background_color": "#E9EDFB", "cta_text_color": "#FFFFFF", "heading_color": "#000000", "description_color": "#111111", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" }, "dark": { "cta_button_color": "#486AEC", "background_color": "#1C1C24", "cta_text_color": "#FFFFFF", "heading_color": "#FFFFFF", "description_color": "#E0E0E0", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" } },
                "internal_app_native": { "light": { "cta_button_color": "#486AEC", "background_color": "#E9EDFB", "cta_text_color": "#FFFFFF", "heading_color": "#000000", "description_color": "#111111", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" }, "dark": { "cta_button_color": "#486AEC", "background_color": "#1C1C24", "cta_text_color": "#FFFFFF", "heading_color": "#FFFFFF", "description_color": "#E0E0E0", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" } },
                "full_screen_native": { "light": { "cta_button_color": "#486AEC", "background_color": "#E9EDFB", "cta_text_color": "#FFFFFF", "heading_color": "#000000", "description_color": "#111111", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" }, "dark": { "cta_button_color": "#486AEC", "background_color": "#1C1C24", "cta_text_color": "#FFFFFF", "heading_color": "#FFFFFF", "description_color": "#E0E0E0", "corner_radius_dp": 12, "ad_label_background_color": "#486AEC", "ad_label_stroke_color": "#FFFFFF", "ad_label_text_color": "#FFFFFF" } }
            }
        }
    },
    "release_ad_configuration": {
        "_note": "Identical shape to debug_ad_configuration above — same ~28 placement keys, pacing fields, and native_ad_design block. Replace every ca-app-pub-3940256099942544/... test ID with your live unit IDs before publishing; leave debug_ad_configuration on test IDs."
    }
}
```

</details>

`release_ad_configuration` in the real file is a full duplicate of
`debug_ad_configuration`'s shape above (all ~28 placements, pacing, and
`native_ad_design`) with live ad unit IDs instead of test ones — omitted here
to keep this page scannable. Copy the actual file from the SDK repo root
(`remote_config_ad_configuration.json`) rather than retyping it by hand, and
paste the whole thing — both blocks — as the single `ad_configuration` value.

## Split parameters (four smaller JSONs)

:::info[Added in 2.1.12]
Optional. The combined `ad_configuration` parameter keeps working, so you can move one piece at a time.
:::

The ad configuration can live in up to four smaller parameters instead of one big JSON: the
debug block, the release block, and a native ad design for each. With the default
`configKey` (`ad_configuration`) the parameters are:

| Parameter | Holds |
|---|---|
| `ad_configuration` | The combined JSON, as before |
| `ad_configuration_debug` | The **content** of `debug_ad_configuration`: placements, pacing, floors |
| `ad_configuration_release` | The **content** of `release_ad_configuration` |
| `remote_config_native_design_debug` | The debug `native_ad_design` object: `{ "default": …, "overrides": … }` |
| `remote_config_native_design_release` | The release `native_ad_design` object |

Each split value is the content of the block, **not** wrapped in `debug_ad_configuration`. A split
block starts like this, and a design value is the object that used to sit under `native_ad_design`:

```json title="ad_configuration_release"
{
  "added_in_app_version": "1.0.0",
  "current_app_version": "1.4.11",
  "ads_enabled": true,
  "interstitial_count": 1,
  "floor_fail_limit": 3,
  "app_open": { "enable": true, "adId": "ca-app-pub-XXXX/…" }
}
```

`added_in_app_version` and `current_app_version` are informational: the SDK only prints them in the
log, so you can see which app version a value was written for. Keep the block-level settings
(`ads_enabled`, pacing, floors) at the top, before the placements. Templates for all four live at the
SDK repo root: `remote_config_ad_configuration_debug.json`, `remote_config_ad_configuration_release.json`,
`remote_config_native_design_debug.json` and `remote_config_native_design_release.json`.

### Where each piece comes from

The four pieces — debug block, release block, debug design, release design — are each resolved on
their own, from the first of these that has it:

1. its **split parameter** from Firebase
2. the matching part of the **combined** parameter from Firebase
3. its **split in-app default**
4. the matching part of the **combined** in-app default
5. the SDK's **bundled** default

A design that has no parameter of its own falls back to a `native_ad_design` written inside its
block. Empty or malformed values are **skipped**, and a malformed one is logged as a warning, so one bad
piece never takes the others down. `config_version` is read from the combined parameter only.
A build still reads only its own pieces: a debug build uses the debug block and the debug design.

The fetch log and `logAdConfiguration` say where every piece came from:

```
pieces: debug=REMOTE split (app v1.4.0 → v1.4.11), debug design=REMOTE design param, release=DEFAULT split, release design=BUNDLED combined
```

### Parameter names for apps that share a Firebase project

The names above are defaults. When several apps share one Firebase project, give each app its own on
the defaults builder; any name you leave out keeps its default:

```kotlin
RemoteConfigDefaults.Companion.Builder()
    .setSplitAdConfigurationKeys(
        debugKey = "photo_ads_debug",
        releaseKey = "photo_ads_release",
        debugNativeDesignKey = "photo_native_design_debug",
        releaseNativeDesignKey = "photo_native_design_release"
    )
    // or one at a time: setDebugAdConfigurationKey(…), setReleaseAdConfigurationKey(…),
    // setDebugNativeAdDesignKey(…), setReleaseNativeAdDesignKey(…)
```

If you pass a custom `configKey` to `initWithRemoteConfig`, the debug and release names follow it
(`<configKey>_debug`, `<configKey>_release`); the two design names do not.

### In-app defaults for the split parameters

The in-app defaults mirror the four parameters: the values used until the first fetch, and offline.

```kotlin
RemoteConfigDefaults.Companion.Builder()
    .setDebugAdConfigurationAsset(this, "default_ad_configuration_debug.json")
    .setReleaseAdConfigurationAsset(this, "default_ad_configuration_release.json")
    .setDebugNativeAdDesignAsset(this, "default_native_ad_design_debug.json")
    .setReleaseNativeAdDesignAsset(this, "default_native_ad_design_release.json")
    // or inline: setDebugAdConfigurationJson(…), setReleaseAdConfigurationJson(…),
    //            setDebugNativeAdDesignJson(…), setReleaseNativeAdDesignJson(…)
    .build()
```

`setAdConfigurationAsset` (one combined default file) still works, and you can mix the two styles.

:::warning[Older app versions only read the combined parameter]
Apps on `2.1.11` or older never look at the split parameters. **Keep the combined `ad_configuration`
parameter published until those app versions are gone**, and update it alongside the split ones if
they still need ad changes.
:::

**Moving over:** add the four split parameters in the console and publish, check that the log shows
`REMOTE` for each piece, and only then retire the combined parameter once no older app needs it.

## Shipping your own default JSON

By default, the pre-fetch/offline configuration is the bundled test-ID JSON.
To make your app's real ad unit IDs and pacing active from the very first
launch — before Firebase responds — supply your own:

```kotlin
AdMobManager.getInstance(this).initWithRemoteConfig(
    appId = "ca-app-pub-XXXXXXXX~YYYYYYYY",
    isDebug = BuildConfig.DEBUG,
    // configKey = "remote_config_json",   // only if your console parameter isn't named ad_configuration
    defaults = RemoteConfigDefaults.Companion.Builder()
        .setAdConfigurationAsset(this, "default_ad_configuration.json")            // app/src/main/assets/
        // or inline: .setAdConfigurationJson(defaultAdConfigJson)
        .setNavigationConfigurationAsset(this, "default_navigation_configuration.json")
        // or inline: .setNavigationConfigurationJson(defaultNavigationJson)
        .build()
) { success -> }
```

`setNavigationConfigurationAsset` is the default for the **second** parameter,
`app_navigation_configuration` (see
[Navigation Configuration](/xml-sdk/navigation-configuration)): the value used until
that parameter is fetched, and offline.

If an app-supplied JSON fails to parse, the SDK logs a warning and falls back — to
the bundled asset for the ad config, to the in-code navigation defaults for
navigation. It never crashes on a bad default.

**Fetch timeout** (default **8 s**, `fetchTimeoutMillis`; `0` waits forever): if the
fetch hasn't completed in time, the callback fires with `false` so the app proceeds
on defaults — but the request keeps running in the background. When it does arrive,
it's activated and applied automatically, so later reads (`adIdFor`, `isEnabled`, …)
return the fresh values. The callback fires exactly once.

The [Startup Flow](/xml-sdk/startup-flow) has its own, shorter wait on top of this
(`remoteConfigTimeoutMs`, 6 s, counted from when the splash calls `start`) so the splash
never sits waiting for a slow fetch.

## Loading ads by placement key (recommended)

Every loader has `...ForPlacement` variants that take an `AdPlacementKeys`
constant instead of a raw ad unit ID. The SDK checks `ads_enabled` (global)
AND the placement's own `enable` flag AND that the resolved ID is well-formed,
then resolves the ad unit ID internally:

```kotlin
val mgr = AdMobManager.getInstance(application)

mgr.bannerAdLoader.showAdaptiveBannerForPlacement(
    this, shimmer, frame, AdPlacementKeys.HOME_BANNER, 5000
) { }

mgr.interstitialAdLoader.showAdForPlacement(
    this, AdPlacementKeys.INTERNAL_APP_INTERSTITIAL
) { proceed -> if (proceed) goToNextScreen() }

mgr.nativeAdLoader.loadAndShowForPlacement(AdPlacementKeys.HOME_NATIVE, builder) { }
```

### Disabled-placement callback semantics

This is the part that's easy to get backwards — memorize the asymmetry:

| Ad type | Methods | Callback when disabled |
|---|---|---|
| Native / Banner | all `...ForPlacement` | `false` **and** container collapsed (`GONE`, shimmer hidden) |
| Interstitial | `loadAdForPlacement`, `loadAdWithTimeOutForPlacement` | `false` |
| Interstitial | `showAdForPlacement`, `showAndLoadAdForPlacement`, `showAdWithTimeAndCounterForPlacement`, `loadAndShowAdForPlacement` | **`true`** — navigation proceeds |
| Rewarded | `loadAdForPlacement` | `false` |
| Rewarded | `loadAndShowAdForPlacement` | **`true`** |
| App Open (start / resume) | `loadAppOpenAd`, `loadResumeAd`, `showAppOpenAdIfAvailable`, `showResumeAdIfAvailable` | `false` |

App open ads have no placement-key parameter — `appOpenAdLoader` always uses
the fixed `app_open` (start) and `app_open_resume` placements, checked
automatically on every load/show, including the automatic resume-ad lifecycle.

### Manual resolution

The raw-ID methods still work if you want to resolve a placement yourself:

```kotlin
if (mgr.isEnabled(AdPlacementKeys.HOME_BANNER)) {
    mgr.bannerAdLoader.showAdaptiveBanner(
        this, shimmer, frame, mgr.adIdFor(AdPlacementKeys.HOME_BANNER), 5000
    ) { }
}
```

- `mgr.adIdFor(key)` — the placement's ad unit ID (the **standard** floor, or the first enabled floor when `adId` is empty)
- `mgr.adIdsFor(key)` — every enabled floor's ad unit ID, highest first — see [eCPM Floors](/xml-sdk/ecpm-floors)
- `mgr.isEnabled(key)` — `ads_enabled` AND placement `enable` AND at least one enabled floor with a well-formed ID
- `mgr.isEnabled(key, point)` — same, plus blocked if `point` is in that placement's `points` list
- `mgr.nativeColorsFor(key, isDark)` — native ad palette for a placement + theme

## Per-point control

A single placement (one ad unit ID) is often reused across several screens. To
block it at *some* call sites without touching the others, pass an optional
`point` — a free-form call-site token you choose — next to `placementKey`:

```kotlin
// Reused everywhere, but Remote Config lists "settings" in
// internal_app_interstitial.points, so just this call site is blocked.
mgr.interstitialAdLoader.loadAndShowAdForPlacement(
    this, AdPlacementKeys.INTERNAL_APP_INTERSTITIAL, point = "settings"
) { proceed -> if (proceed) goToNextScreen() }
```

```json title="ad_configuration → internal_app_interstitial"
{
  "enable": true,
  "adId": "ca-app-pub-xxx/111",
  "points": ["settings", "editor"]
}
```

Rules:

- **Listed → blocked. Not listed / no `points` array / no `point` passed → shows.** A screen you forgot to add still shows ads — the safe default.
- Tokens are normalized (`trim().lowercase()`) on both sides, so `"Settings "` matches `"settings"`.
- `adIdFor(key)` is unaffected — every point still shares the one ad unit.
- Blocked callback semantics match the disabled-placement table above.
- `mgr.observedPoints()` returns every `"placement:point"` combo seen at runtime — useful for a debug screen that lists candidate points to block.

## Native ad design (light/dark)

With the placement-key native methods, the color palette is applied
**automatically** — any color you didn't set explicitly on `NativeAdBuilder`
is filled from `native_ad_design` for that placement, matching the current
theme. Explicit setters always win over the remote palette.

```kotlin
val builder = NativeAdBuilder.Builder(R.layout.native_splash, frame, shimmer)
    .setShowMedia(true) // visibility toggles only — no colors needed
    .build()
mgr.nativeAdLoader.loadAndShowForPlacement(AdPlacementKeys.SPLASH_NATIVE, builder) { }
```

`native_ad_design.default` supplies the palette for every native placement;
`native_ad_design.overrides.<placement>` replaces it for that placement only.

## Pacing values

Applied automatically on every (re-)apply:

| JSON key | Effect |
|---|---|
| `ads_enabled` | `false` → all ads suppressed (the premium path); callbacks still fire `true` so UI proceeds. Tracked apart from the user's premium status: a later config with `true` turns ads back on — see [Frequency & Premium Controls](/xml-sdk/frequency-premium-controls) |
| `native_ad_refresh_time` | seconds after a native ad was first shown, once the next show call also loads a fresh one in the background (the cached ad is still displayed instantly). `0` never refreshes. Default `15` |
| `banner_ad_refresh_time` | seconds a loaded banner is **reused** from the cache before the next call requests a fresh one. `0` or less means 15. Default `15` — see [Banner Ads](/xml-sdk/ad-formats/banner#banner-caching) |
| `interstitial_count` | show an interstitial every N actions (`showAdWithTimeAndCounter`) |
| `interstitial_delay_min_sec` | minimum seconds between interstitials |
| `interstitial_delay_max_sec` | force-show after this many seconds |
| `floor_fail_limit` | failures in a row before a high or medium eCPM floor is skipped for a while. `0` = never skip. Default `3` — see [eCPM Floors](/xml-sdk/ecpm-floors) |
| `floor_cooldown_min` | minutes a cooled-down floor is skipped. The standard floor is never skipped. Default `10` |
| `inter_premium_every_n` | every Nth `showAdWithTimeAndCounter` interstitial opens your premium screen instead of the ad. `0` = off (default). Needs `setInterstitialPremiumLauncher` in the app — see [Frequency & Premium Controls](/xml-sdk/frequency-premium-controls#premium-screen-in-place-of-an-interstitial) |
| `inter_premium_on_ad_fail` | `true` opens the premium screen when that interstitial can't be shown (no fill, failed, timed out). Default `false` |
| `inter_premium_max_per_session` | most premium screens opened this way per app process. `0` = no cap. Default `2` |
| `resume_delay_sec` | background seconds before a resume app-open ad |
| `app_update_type` | `0` flexible, `1` immediate, anything else = no in-app update. Independent of `ads_enabled` — see [In-App Updates](/xml-sdk/app-update) |

`app_open_resume.enable` gates the resume ad through the placement check on
every load/show — it does **not** touch `setShouldShowResumeAd`, which is a
separate, app-controlled override that Remote Config never overwrites.

## Custom (non-ad) keys

Project-specific parameters work through generic accessors:

```kotlin
val value    = mgr.getRemoteString("user_custom_value", "N/A")
val flag     = mgr.getRemoteBoolean("show_onboarding", true)
val count    = mgr.getRemoteInt("max_free_features", 3)
val json     = mgr.getRemoteJson("user_custom_json")      // org.json.JSONObject?
val list     = mgr.getRemoteJsonArray("user_custom_list") // org.json.JSONArray?
```

Fallback order is always: fetched Firebase value → in-app custom default (via
`RemoteConfigDefaults.Builder().addCustomDefault(...)`) → the default passed at
the call site.

:::info[Fixed in 2.1.10]
For `getRemoteBoolean`, `getRemoteInt` / `getRemoteLong` and `getRemoteDouble`, a key that
Firebase has **no value for** (not in the fetched config, not in Firebase's defaults) used to
return `false` / `0`, hiding the default you passed. It now falls through to your default, as
this order says. If you relied on the old `false` / `0`, pass it explicitly.
:::

## Reading every value (debugging)

Two different tools, depending on what you actually need — don't reach for
the wrong one:

### Every key Firebase has, regardless of schema

`AdsRemoteConfig.getAllValues()` wraps Firebase's own `FirebaseRemoteConfig.all`
and returns **every parameter currently fetched**, as `String`, whether or not
the SDK has a typed accessor for it — including keys you haven't written any
code against yet:

```kotlin
val all: Map<String, String> = AdMobManager.getInstance(application).remoteConfig.getAllValues()
all.forEach { (key, value) -> Log.d("RemoteConfig", "$key = $value") }
```

Falls back to the in-app defaults map if Firebase isn't available, so it never
throws. This is the right call for a generic "list everything currently in the
console" debug screen — but it gives you flat strings, not the parsed
placement/pacing/design structure.

### The sample app's schema-aware dump (what `AdsApplication` actually logs)

For day-to-day debugging, the sample app does **not** call `getAllValues()` —
it logs the fully-parsed `ad_configuration` object plus a handful of named
custom keys, grouped by meaning instead of a flat key list. Called once from
the `initWithRemoteConfig` completion callback:

```kotlin
private fun logRemoteConfigTestResults(fetchSuccess: Boolean) {
    val mgr = AdMobManager.getInstance(this)
    val config = mgr.remoteConfig.getRemoteAdConfig()

    logEnvironmentBlock("debug_ad_configuration", config.debug)
    logEnvironmentBlock("release_ad_configuration", config.release)
    logResolvedNativeDesigns(mgr)   // logs adIdFor(...) for every native placement
    logCustomValues(mgr)            // logs named custom keys via getRemoteString/getRemoteJson
}
```

`logCustomValues` is intentionally explicit about which custom keys it prints
— it isn't a generic enumeration, it's whichever keys you've added a log line
for (`user_custom_value`, `user_custom_json`, …). Copy this pattern (it's
self-contained) into your own app and add a line per custom key you own.

### Other built-in debug helpers on `AdsRemoteConfig`

```kotlin
rc.logAdConfiguration(BuildConfig.DEBUG)                 // full structured dump, as above
rc.logRemoteConfigStatus()                               // one-line fetch status
rc.testRemoteConfigKeys(listOf("user_custom_value"))      // Map<key, Pair<value, source>> for keys you name
```

## Firebase console setup

1. Remote Config → **Add parameter** → key `ad_configuration`, type **JSON**
2. Paste the maintained JSON (`remote_config_ad_configuration.json`)
3. In `release_ad_configuration`, replace every test ID
   (`ca-app-pub-3940256099942544/...`) with your **live** unit IDs; leave
   `debug_ad_configuration` on test IDs
4. If the app offers in-app updates, set `app_update_type` in the block you want
   (`release_ad_configuration` for a release build)
5. **Add a second parameter** → key `app_navigation_configuration`, type **JSON**, and
   paste `navigation_config_template.json` (see
   [Navigation Configuration](/xml-sdk/navigation-configuration)). Apps that ship the
   default JSON asset work without it, but nothing can then be changed remotely
6. Publish — debug builds fetch instantly (0s interval), release builds cache
   for 12h

**Using the four split parameters instead** (`2.1.12`+): in step 1 add `ad_configuration_debug`,
`ad_configuration_release`, `remote_config_native_design_debug` and `remote_config_native_design_release`
(type **JSON**, or your own names from `setSplitAdConfigurationKeys`), and paste the matching split
template into each. Everything else is the same. See [Split parameters](#split-parameters-four-smaller-jsons).

If your console parameter for the ad JSON isn't named `ad_configuration`, pass its name
as `configKey` to `initWithRemoteConfig` (the sample app uses `remote_config_json`).

## Testing checklist

- [ ] Fresh install, airplane mode → bundled default JSON drives ads, no crash
- [ ] Toggle a placement's `enable: false` → that placement stops after the next fetch; others unaffected
- [ ] `ads_enabled: false` in the debug block → all ads suppressed, UI still proceeds
- [ ] Add `"points": ["settings"]` to a placement, call it with `point = "settings"` from that screen → blocked; the same placement from another screen (different/no `point`) still shows
- [ ] Dark theme → native ads use the `dark` palette
- [ ] Malformed JSON in console → parser falls back to the bundled default, app keeps running
- [ ] Release build reads `release_ad_configuration` only
- [ ] Split parameters published → Logcat `pieces:` shows `REMOTE split` / `REMOTE design param` for each piece
- [ ] One split value made malformed → a warning is logged and that piece falls back, the others still apply
- [ ] `adId_high` added to a placement → `AdFloors` logs show the high floor tried first (see [eCPM Floors](/xml-sdk/ecpm-floors#setting-it-up))
- [ ] `app_update_type: -1` → no update dialog anywhere; `0` / `1` → the matching update flow on a Play-installed build
- [ ] Reorder `flows.first_launch` in `app_navigation_configuration` → the journey follows the new order after the next fetch (`nav.logConfig()` shows `source: REMOTE CONFIG`)

If something isn't behaving, see [Troubleshooting](/xml-sdk/troubleshooting#remote-config-values-look-stale).
