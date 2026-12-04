---
sidebar_position: 7
title: Frequency & Premium Controls
---

# Frequency & Premium Controls

## Premium — `AdMobManager.isPremium`

```kotlin
AdMobManager.isPremium = true      // direct
adMobManager.setPremium(true)      // fluent instance setter — mutates the same flag
```

:::warning[It's a process-wide static, not per-instance]
`isPremium` lives on `AdMobManager`'s companion object
(`@JvmStatic var isPremium: Boolean`) — every `AdMobManager` instance in the
process reads the same flag. `setPremium(Boolean)` is an instance method for
fluent chaining, but it sets that one shared value.
:::

:::info[Changed in 2.1.12 — two reasons for `isPremium` to be true]
`isPremium` now reads `true` when **the user is premium** (what you set) **or** the active ad config
has `ads_enabled: false`. The two are tracked separately. Setting `isPremium = false` clears only the
user's premium status, and it never overrides the config's kill switch. In turn, a later config with
`ads_enabled: true` (for example the fetched one, after an in-app default with `false`) turns ads
back on without touching a real premium purchase. Before, the kill switch set the one flag to `true`
and nothing could undo it until the next launch.
:::

Every public load/show entry point checks this (directly, or via
`Utilities.shouldShowAd`) and still invokes its callback with `true` when
skipping — so your navigation/unlock logic doesn't need a separate premium
branch at every call site:

```kotlin
// No premium check needed here — the loader already skips internally
// and still calls back with true so the flow proceeds.
interstitialAdLoader.loadAndShowAdForPlacement(
    activity, placementKey = AdPlacementKeys.INTERNAL_APP_INTERSTITIAL
) { proceed ->
    if (proceed) goToNextScreen()
}
```

If you're on [Remote Config](/xml-sdk/remote-config), the global `ads_enabled: false`
kill switch behaves the same way — it's the remote equivalent of premium, for
suppressing ads without a release. It is re-read on every config apply, so setting it back to `true`
brings ads back in the same session.

Premium also reaches a few places that aren't ad calls:

- **Navigation.** `premium` and `premium_offer` steps are **skipped** for premium users,
  so a journey never shows a paywall to someone who already paid — see
  [Navigation Configuration](/xml-sdk/navigation-configuration#skipping-rules). Remote
  Config's `ads_enabled: false` makes `isPremium` read `true`, so it skips those steps too
  for as long as it stays `false`.
- **In-app updates ignore premium** (and `ads_enabled`) on purpose. A premium user still
  gets update prompts — see [In-App Updates](/xml-sdk/app-update).
- **Deferred ads init.** While `setDeferAdsInit(true)` is waiting for `initializeAds()`,
  the automatic resume ads stay idle — see [Startup Flow](/xml-sdk/startup-flow#what-setdeferadsinit-does).

## Interstitial frequency — counter + time window

Backed by `TimeManager` (tracks elapsed time since app start) and three
`AdController` fields, all configured once and then left alone:

```kotlin
// Application.onCreate
adMobManager
    .setInterstitialCounter(3)      // show every 3rd call to showAdWithTimeAndCounter
    .setInterstitialAdMinTime(10)   // minimum seconds between interstitials
    .setInterstitialAdMaxTime(20)   // force-show once this many seconds have passed, counter or not
```

```kotlin
// Anywhere — no manual timing checks needed
interstitialAdLoader.showAdWithTimeAndCounterForPlacement(
    activity,
    AdPlacementKeys.INTERNAL_APP_INTERSTITIAL,
    showForcefully = false // false = respect the timing/counter logic above
) { }
```

Set `showForcefully = true` to bypass the pacing logic for one call (e.g. a
deliberate "watch this ad now" moment) without touching the configured
values. Call `interstitialAdLoader.resetFrequencyCap()` to clear the counter
and time state — useful after a refund or a subscription change that should
reset the user back to a clean pacing cycle.

## Premium screen in place of an interstitial

:::info[Added in 2.1.11]
Opt-in. Nothing changes until Remote Config turns it on **and** the app says which screen to open.
:::

Every Nth time `showAdWithTimeAndCounter` decides an interstitial is due, the SDK can open
your app's premium (paywall) screen instead of the ad, then carry on exactly as it would after
an ad.

**1. Tell the SDK which screen to open** — once, in `Application.onCreate`:

```kotlin
adMobManager.setInterstitialPremiumLauncher { activity ->
    Intent(activity, PremiumActivity::class.java)
        .putExtra(PremiumActivity.EXTRA_FROM_AD_SLOT, true)   // so the screen knows why it opened
}
```

The Intent must **name the Activity class** (`Intent(activity, X::class.java)`); an implicit
Intent is skipped. Return `null` to skip the premium screen for that call, or pass `null` to
`setInterstitialPremiumLauncher` to turn the feature off.

**2. Turn it on from Remote Config** — three keys in each `ad_configuration` block, applied on every
fetch like the other pacing values:

| JSON key | Default | Effect |
|---|---|---|
| `inter_premium_every_n` | `0` | Every Nth slot opens premium, the others show the ad: `3` = ad, ad, premium, ad, ad, premium. `0` = off |
| `inter_premium_on_ad_fail` | `false` | `true` also opens premium when that interstitial can't be shown (no fill, failed to load, timed out, or failed to show), instead of just continuing |
| `inter_premium_max_per_session` | `2` | Most premium screens opened this way per app process, both reasons together. `0` = no cap |

Missing keys use these defaults, so existing configs keep working with the feature off.

### What counts as a slot

A slot is each `showAdWithTimeAndCounter` (or `showAdWithTimeAndCounterForPlacement`) call that
**passes the timer/counter gate** — or has `showForcefully = true`. These do **not** count:

- calls the pacing rules block (`interstitial_count`, min and max time),
- calls skipped because the user is premium or there is no network,
- every other interstitial method (`showAd`, `showAndLoadAd`, `loadAndShowAd`).

The count lives for the app process, so the pattern carries across screens. Once
`inter_premium_max_per_session` is reached, every later slot shows the ad.

### What your callback sees

- The premium screen replaces the ad **and your callback runs after it closes**, with `true`, as
  after a shown ad — navigation carries on as usual. The interstitial timer and counter restart.
- The SDK knows the screen is closed when that Activity is **destroyed by `finish()`**, so close it
  with `finish()` (not by launching another screen over it).
- If the screen can't be opened (no Intent, the host Activity is finishing, `startActivity` threw):
  a slot goes on to show the ad as normal; the *ad unavailable* case reports `false`.
- Premium users never get here — the call returns before the slot is counted.

On the premium screen, when it is opened by the SDK, just go back:

```kotlin
class PremiumActivity : AppCompatActivity() {
    private val fromAdSlot by lazy { intent.getBooleanExtra(EXTRA_FROM_AD_SLOT, false) }

    private fun onCloseTapped() {
        if (fromAdSlot) {
            finish()          // the SDK then continues the flow that asked for the ad
            return
        }
        // ...your normal close flow (e.g. the navigation journey's onPremiumClose)
    }

    companion object { const val EXTRA_FROM_AD_SLOT = "extra_from_ad_slot" }
}
```

If the user buys, set `AdMobManager.isPremium = true` as usual; later calls then skip ads and
this slot alike.

### Overriding it in code

The Remote Config values are applied through `setInterstitialPremiumSlot`. Call it yourself to
override them, for example in a debug build:

```kotlin
adMobManager.setInterstitialPremiumSlot(
    PremiumSlotConfig(everyNthSlot = 3, showOnAdUnavailable = true, maxPerSession = 2)
)
```

The next Remote Config apply replaces what you set, and `maxPerSession` defaults to `0` (no cap)
when you build the config in code, unlike the `2` in the JSON. The slot count is kept across calls.

### Seeing it work

Each premium screen opened this way logs one analytics event, `inter_premium_shown`, with the usual ad
parameters (`ad_placement`, `ad_point`, `screen`, `ad_unit_id`) and `reason`: `slot` or
`ad_unavailable`. In Logcat, filter `Monetization :- Premium slot`:

```
Premium slot #3 (every 3, shown 0/2) → PREMIUM
Premium shown instead of interstitial (slot), 1 this session
Premium slot closed — continuing
```

To test, set `inter_premium_every_n` to `1` in the debug block: every counted call opens premium until the
cap. See [Troubleshooting](/xml-sdk/troubleshooting#the-premium-screen-doesnt-open-in-place-of-an-interstitial)
if it doesn't.

## `AdController` reference

The shared, mutable config object every loader reads. You rarely touch it
directly — the `AdMobManager` fluent setters write to it — but it's useful to
know what's actually being configured:

| Field | Default | Set via |
|---|---|---|
| `openAdResumeTime` | `5` | `setOpenAdResumeTime` |
| `interstitialAdMinTime` | `0` | `setInterstitialAdMinTime` |
| `interstitialAdMaxTime` | `0` | `setInterstitialAdMaxTime` |
| `nativeAdRefreshTime` | `0` | `setNativeAdRefreshTime` (milliseconds); Remote Config's `native_ad_refresh_time` is in seconds |
| `bannerAdRefreshTime` | `15000` (ms) | `setBannerAdRefreshTime`; Remote Config's `banner_ad_refresh_time` is in seconds |
| `interstitialCounter` | `0` | `setInterstitialCounter` |
| `interstitialLoadTimeout` | `8000` (ms) | `setInterstitialLoadTimeout`: how long `showAd` / `showAndLoadAd` / `showAdWithTimeAndCounter` wait for an interstitial that isn't ready |
| `shouldShowResumeAd` | `true` | `setShouldShowResumeAd` |
| `resumeAdAutoPreload` | `true` | `setResumeAdAutoPreload`; `false` loads the resume ad on return instead of in the background |
| `resumeAdLoadTimeout` | `8000` (ms) | second argument of `setResumeAdAutoPreload` |
| `resumeAdLoadingDialog` | `null` | `setResumeAdLoadingDialog`; `null` shows no dialog |
| `resumeAdDialogDelay` | `1000` (ms) | second argument of `setResumeAdLoadingDialog` |
| `resumeAdExcludedActivities` | empty | `setResumeAdExcludedActivities`: screens that never get a resume ad |
| `appOpenAdStartId` | `""` | `setAppOpenAdStartId` |
| `appOpenAdResumeId` | `""` | `setAppOpenAdResumeId` |
| `isSplash` | `false` | `setSplash` |
| `awaitingAdsInit` | `false` | set by `setDeferAdsInit(true)` until ads are initialized; keeps the resume-ad handlers idle |
| `adsEnabled` | `true` | driven by Remote Config's `ads_enabled`, not a direct setter. Surfaces through `AdMobManager.isPremium`, apart from the user's own premium status |
| `adConfig` | — | the active `AdEnvironmentConfig` once Remote Config is applied |

## Network gate

Every loader checks connectivity before issuing a request, via
`Utilities.shouldShowAd(context)` (which itself combines the premium check
above with `Utilities.isNetworkAvailable(context)`). You can check it
yourself if you want to skip showing loading UI when offline:

```kotlin
if (Utilities.isNetworkAvailable(context)) {
    bannerAdLoader.showAdaptiveBannerForPlacement(
        activity, shimmer, frame, AdPlacementKeys.HOME_BANNER
    ) { }
}
```
