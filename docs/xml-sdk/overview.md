---
sidebar_position: 1
title: Overview
---

# Ozi AdMob SDK — Overview

`com.ozi.admob:ads` is the one library every Ozi app uses for monetization: ads,
remote-driven configuration, in-app updates, a one-call startup flow, and the
splash → onboarding → main navigation flow.
It exists so that pattern lives in **one place** instead of being re-implemented
(and drifting) app by app.

This site documents the **Next-Gen line** — the current `2.1.10` release,
built on Google's [GMA Next-Gen SDK](https://developers.google.com/ad-manager/mobile-ads-sdk/android/next-gen)
(`com.google.android.libraries.ads.mobile.sdk:ads-mobile-sdk`, currently
**`1.7.0`**) rather than the legacy `com.google.android.gms:play-services-ads`.
The two ad SDKs cannot coexist in one APK, so this line excludes the legacy
dependency at the Gradle level. Adding mediation? See
[Getting Started → Picking mediation adapter versions](/xml-sdk/getting-started#picking-mediation-adapter-versions)
— adapter compatibility doesn't line up with this version number the way you'd expect.

## What it's a facade over

```
Your App
   │
   ▼
AdMobManager  ──── one singleton per process, owns every ad loader
   │
   ├── appOpenAdLoader        (GMA Next-Gen AppOpenAdPreloader)
   ├── interstitialAdLoader   (GMA Next-Gen InterstitialAdPreloader)
   ├── rewardedAdLoader       (GMA Next-Gen RewardedAdPreloader)
   ├── bannerAdLoader         (adaptive / medium-rect / collapsible)
   ├── nativeAdLoader         (GMA Next-Gen NativeAdPreloader)
   │
   ├── appUpdate              Google Play in-app updates (Remote Config controlled)
   ├── startup                Remote Config → update → consent → one callback
   │
   ├── AdController           shared mutable config (timings, ad unit IDs, splash flag)
   └── AdsRemoteConfig        Firebase Remote Config wrapper (lazy)
```

Fullscreen formats (app open, interstitial, rewarded, native) use the Next-Gen
SDK's own preloaders instead of a hand-rolled cache — the SDK's job is
placement resolution, frequency gating, analytics, and a consistent API, not
reimplementing ad caching.

## Why one SDK for every app

- **Ad IDs and pacing live in Firebase Remote Config**, not in app code. Every
  app reads the same `ad_configuration` JSON parameter shape (~28 placements +
  pacing + native ad colors). Change a value in the console and every app
  picks it up on its next fetch — no release needed. See
  [Remote Config](/xml-sdk/remote-config).
- **The splash → language → onboarding → premium → main journey** is also
  config-driven: an ordered screen list per launch type in one
  `app_navigation_configuration` parameter, so moving a screen needs no release — see
  [Navigation Configuration](/xml-sdk/navigation-configuration).
- **App start is one call.** Remote Config, the update check and the consent form run
  as a single sequence and hand control back to your app — see
  [Startup Flow](/xml-sdk/startup-flow).
- **In-app updates are a Remote Config switch** (`app_update_type`) — see
  [In-App Updates](/xml-sdk/app-update).
- **The public API is deliberately stable.** Method names, parameters, and
  placement keys don't change between patch releases, so a patch upgrade is a
  version-number bump. A minor release (like `2.1`) can carry changes that need a
  small edit; they are always listed in the upgrade notes below.

## Where things live

| Concern | Class | Package |
|---|---|---|
| Entry point / singleton | `AdMobManager` | `domain.core` |
| Shared config object | `AdController` | `domain.utils` |
| App Open + Resume | `AppOpenAdLoader`, `ResumeAdManager`, `StartAdManager` | `domain.ads.app_open` |
| Interstitial | `InterstitialAdLoader` | `domain.ads.interstitial` |
| Rewarded | `RewardedAdLoader` | `domain.ads.rewarded` |
| Banner | `BannerAdLoader` | `domain.ads.banner` |
| Native | `NativeAdLoader`, `NativeAdBuilder` | `domain.ads.native_ad` |
| Remote Config | `AdsRemoteConfig`, `AdConfigParser` | `domain.remote_config` |
| Navigation | `NavigationFlowManager`, `NavigationHost` | `domain.navigation` |
| Startup flow | `StartupFlow`, `StartupOptions`, `StartupResult` | `domain.startup` |
| In-app updates | `AppUpdateController`, `AppUpdateUiModel` | `domain.app_update` |
| Consent (UMP) | `AdsConsentManager` | `domain.consent` |
| Analytics | `AdsAnalytics`, `AnalyticsManager` | `domain.analytics`, `domain.utils` |

## Invariants every integration must respect

These hold across every app that uses the SDK — if a change you're making
seems to require breaking one of these, stop and check with the SDK owner
first:

1. **Premium check** — every public load/show entry point respects the global
   `AdMobManager.isPremium` switch and still invokes its callback with `true`
   so the caller's flow proceeds even when the ad is skipped.
2. **Ad unit ID validation** — public methods that accept a raw ad ID validate
   the `ca-app-pub-...` format; invalid IDs throw from `AdMobManager` setters
   but are only logged + skipped inside loaders.
3. **Interstitial has two independent flows** — `loadAd`/`showAd` and
   `loadAndShowAd` keep separate ad references and loading flags so they can't
   race each other.
4. **`setSplash(true)` must be turned back off** in the splash screen's
   `onDestroy`, or automatic resume ads never fire again.
5. **`setDeferAdsInit(true)` needs an `initializeAds()` call.** With it, ads are not
   initialized until your app does it — normally in the startup callback, whatever
   the consent result. See [Startup Flow](/xml-sdk/startup-flow#what-setdeferadsinit-does).

## What's new in 2.1.10

Everything since `2.1.2`, which covered the startup flow, in-app updates, journey-list
navigation and banner caching. Older versions are in the [release notes](/changelog).

| Change | Details |
|---|---|
| **Next-Gen SDK `1.7.0`** | Up from `1.5.0`, with Google's consent library (UMP) at `4.0.0`. The [standard mediation list](/xml-sdk/getting-started#standard-mediation-networks) is refreshed to match, and Meta Audience Network is now on it |
| **Splash variants `0`–`5`** | New *direct* variants with a banner or native ad and no button. **The old `1`, `2`, `3` are now `3`, `4`, `5`** — see [Navigation Configuration](/xml-sdk/navigation-configuration#splash--get-started-variants) |
| **`nextAfterSplash()`** | Tells the splash which ad the journey will show first, so only that one is preloaded |
| **Consent gates ads** | When the startup flow ran its consent step, `initializeAds()` starts the ads SDK only if consent allows ad requests, and `showPrivacyOptionsForm` starts it later if the user changes their mind. New `isAdsInitialized` — see [Startup Flow](/xml-sdk/startup-flow#consent-gates-ads-never-the-flow) |
| **Ads ready sooner** | Initialization completes when Google's SDK is ready; mediation adapters finish in the background, so one slow adapter no longer holds every ad back — see [Startup Flow](/xml-sdk/startup-flow#ads-are-ready-as-soon-as-the-sdk-is) |
| **Richer analytics** | One event per action (`ad_loaded`, `ad_shown`, …) with `ad_format`, `ad_placement`, `ad_point`, `screen` and more. The old event names are still logged for now — see [Analytics & Consent](/xml-sdk/analytics-consent#ad-events) |
| **Consent API** | Two supported ways to show the form (load now, or preload and show later), a Privacy settings entry, and a form that is never shown late |
| **Resume ads** | Load-and-show on return when nothing is preloaded, an optional loading dialog, screens that never get a resume ad, and an option to stop preloading in the background — see [App Open & Resume Ads](/xml-sdk/ad-formats/app-open-resume#resume-ad-options) |
| **Interstitial wait** | `setInterstitialLoadTimeout` replaces the fixed 8 s, and `showAd` / `showAdWithTimeAndCounter` now honour `dialogTimeout` and `dialogModel` — see [Interstitial Ads](/xml-sdk/ad-formats/interstitial#loading-dialog-and-wait-time) |
| **Remote Config fixes** | `getRemoteBoolean` / `Int` / `Long` / `Double` return **your default** for a key Firebase has no value for, instead of `false` / `0` — see [Remote Config](/xml-sdk/remote-config#custom-non-ad-keys) |

### Upgrading from 2.1.2

Most of this is opt-in, but three items change behavior with no code change:

1. **Splash variant numbers moved.** A Firebase value of `1`, `2` or `3` still parses, but now
   means something else (`1` = direct + banner, with **no Get Started button**). Change
   `first_launch_get_started_variant` / `second_launch_get_started_variant` to `3`, `4`, `5`
   to keep the old screens, and update the `when` in your splash. Remote Config also reaches users
   on older app versions, which still read the old numbers, so change the console values
   together with the app rollout.
2. **Consent can now hold ads back.** If you use the startup flow with `setDeferAdsInit(true)`,
   `initializeAds()` calls `onInitializationFailed` when the user hasn't allowed ad requests.
   Make sure that callback continues your flow, and add a Privacy settings entry
   ([Analytics & Consent](/xml-sdk/analytics-consent#privacy-settings-entry)). Apps that don't use the
   startup flow, or that skip its consent step, behave as before.
3. **Resume ads load on return when nothing is preloaded.** Before, a missing preload meant
   "no ad this time". Now the SDK loads one and shows it within `8 s` unless you turn this
   off. Use `setResumeAdExcludedActivities(...)` for screens that must never be interrupted.

Also worth knowing:

- Your **mediation adapters** should move to the versions in
  [Getting Started](/xml-sdk/getting-started#standard-mediation-networks), which Google's own
  changelogs list as built and tested with Next-Gen `1.5.0` to `1.7.0`.
- **Analytics dashboards** keep working, because the old events are still logged, but you now
  get roughly twice the ad event volume until they are removed.
- Transitive dependency changes (nothing to declare): `ads-mobile-sdk` `1.7.0`, UMP `4.0.0`.

### Upgrading from 2.0.5

Skipping straight from `2.0.5`? Do everything in the list above, plus what `2.1.2` changed.
Nothing else needs to change; the startup flow, in-app updates and the consent methods are opt-in.

1. **Navigation — the one breaking change.**
   - The SDK now reads **`app_navigation_configuration`**, not `navigation_configuration`.
     Create the new parameter in the Firebase console (copy `navigation_config_template.json`),
     and add a `default_navigation_configuration.json` asset passed with
     `setNavigationConfigurationAsset`. Keep the old parameter while older app versions
     are still in use.
   - If you built `NavigationConfig(...)`, `SplashConfig(firstLaunchFlow = …)`,
     `OnboardingConfig` or `PremiumConfig` **in code**, it no longer compiles. Use the default
     JSON file, or the new `Flows` / `FlowStep` shape. The old-to-new mapping is in
     [Navigation Configuration → Migrating from version 1](/xml-sdk/navigation-configuration#migrating-from-version-1).
   - A `NavigationHost` you already wrote, in Kotlin or Java, keeps compiling: `openPremiumOffer` has a default that calls `openPremium`.
2. **Banners are cached for 15 s instead of 4 hours**, so apps that move between screens
   sharing a banner ad unit make more banner requests. Tune `banner_ad_refresh_time`.
3. **New transitive dependencies**, which you don't declare: `com.google.android.play:app-update:2.1.0`
   (nothing is added to the manifest), and the newer Next-Gen SDK (`1.7.0`, was `1.5.0`) and UMP (`4.0.0`).

## Next steps

- New integration → [Getting Started](/xml-sdk/getting-started)
- Already integrated, adding a format → [Ad Formats](/xml-sdk/ad-formats)
- Changing ad IDs/pacing without a release → [Remote Config](/xml-sdk/remote-config)
- Wiring the splash/onboarding journey → [Navigation Configuration](/xml-sdk/navigation-configuration)
- Remote Config, update and consent in one call → [Startup Flow](/xml-sdk/startup-flow)
- Offering Play updates → [In-App Updates](/xml-sdk/app-update)
