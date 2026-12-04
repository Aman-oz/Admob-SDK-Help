---
sidebar_position: 6
title: Analytics & Consent
---

# Analytics & Consent

## Analytics

`AnalyticsManager` wraps Firebase Analytics and is on by default — no
separate setup beyond having `google-services.json` in the app.

```kotlin
val analytics = AnalyticsManager.getInstance(applicationContext)
analytics.sendAnalytics("action detail", "action name")
```

`AdsAnalytics` (package `domain.analytics` on this line — moved from
`domain.apps_flyer` on the legacy line, and AppsFlyer itself is **not** a
dependency here) reports impression-level **revenue** from each format's
`onAdPaid(AdValue)` callback automatically. The ad lifecycle events below are logged
by the loaders themselves; you don't wire any of it up.

### Ad events

The Firebase **event name is the action**, and the **parameters say where it happened**.

| Format | Events logged |
|---|---|
| Banner | `ad_loaded`, `ad_failed`, `ad_impression`, `ad_clicked` |
| Interstitial | `ad_loaded`, `ad_failed`, `ad_failed_to_show`, `ad_shown`, `ad_dismissed`, `ad_clicked` |
| Native | `ad_loaded`, `ad_failed`, `ad_impression`, `ad_clicked` |
| Rewarded | `ad_loaded`, `ad_failed`, `ad_failed_to_show`, `ad_shown`, `ad_dismissed`, `ad_clicked` |
| App open (start and resume) | `ad_loaded`, `ad_failed`, `ad_failed_to_show`, `ad_shown`, `ad_dismissed`, `ad_clicked` |

`ad_failed` means the ad didn't **load**. With [eCPM floors](/xml-sdk/ecpm-floors), it means **every** floor
failed, and `ad_floor_failed` marks one floor that failed while a lower floor is still tried. `ad_failed_to_show` means a loaded full-screen ad was
refused at **show** time, so you can tell supply problems from display problems.

Every one of them carries these parameters:

| Parameter | Value |
|---|---|
| `ad_format` | `banner`, `interstitial`, `native`, `rewarded` or `app_open` |
| `ad_placement` | The Remote Config placement key, e.g. `home_banner`. App open uses `app_open` and `app_open_resume` |
| `ad_point` | The `point` you passed to the `...ForPlacement` call (trimmed and lower-cased), e.g. `after_save` |
| `screen` | The simple class name of the screen the ad belongs to, e.g. `HomeActivity` |
| `ad_unit_id` | The ad unit that served the event |
| `banner_size` | Banners only: `adaptive`, `medium_rec` or `collapsable` |
| `error_code` | `ad_failed`, `ad_floor_failed` and `ad_failed_to_show` only: the error code, or `TIMEOUT` when a wait ran out |
| `ad_floor` | `high`, `medium` or `standard`: the [eCPM floor](/xml-sdk/ecpm-floors#analytics) of the ad unit. Events not tied to one ad unit's load or show, such as `inter_premium_shown`, don't carry it |

**Get a per-position breakdown by passing `point` on every `...ForPlacement` call:**

```kotlin
interstitialAdLoader.showAdForPlacement(
    activity, AdPlacementKeys.INTERNAL_APP_INTERSTITIAL, point = "after_save"
) { }
```

- Without a `point`, `ad_point` is simply absent; `ad_placement` and `screen` are still logged.
- The point is recorded **when the call is made**. A preloaded ad's `ad_shown` and `ad_clicked`
  carry the point it was *shown* at, and its `ad_loaded` the point it was *loaded* at.
- A call that passes a raw ad unit ID gets `ad_placement` only when exactly one Remote Config
  placement owns that ID.
- The same `point` also drives [per-point blocking](/xml-sdk/remote-config#per-point-control) — one
  token serves both.

:::tip[Register the dimensions in GA4]
Register `ad_placement`, `ad_point`, `screen` and `ad_format` as **custom dimensions**
(GA4 → Admin → Custom definitions) to use them in reports. They are always available in
BigQuery without any registration.
:::

### Revenue

Every paid impression also logs **`ad_revenue_sdk`**, tagged like the other ad events so you can split
revenue by where the ad was called:

| Parameter | Value |
|---|---|
| `value` | The impression revenue, in the ad's currency (micros divided by 1,000,000) |
| `currency` | The currency the ad reports; `USD` only if the SDK gives none |
| `ad_format` | The **older label** — `Interstitial`, `Rewarded`, `OpenAd_Start`, `OpenAd_Resume`, and the native and banner labels — so existing dashboards keep working. It is not the lower-case value the other events use |
| `ad_placement`, `ad_point`, `screen`, `ad_unit_id` | Same meaning as above |

:::info[Changed in 2.1.11]
Before `2.1.11`, `ad_revenue_sdk` carried only `value`, `currency` and `ad_format`, and `currency`
was always `USD` whatever the ad reported. The placement, point, screen and ad unit are new, and the
currency is now the ad's own. Native ads also now log **`ad_impression`** where `2.1.3` to `2.1.10`
logged `ad_shown`; move any native report or audience to the new name.
:::

### Premium screen event

When the SDK opens your premium screen in place of an interstitial
([Frequency & Premium Controls](/xml-sdk/frequency-premium-controls#premium-screen-in-place-of-an-interstitial)),
it logs **`inter_premium_shown`** with the ad parameters above and `reason`: `slot` (it was this
call's turn) or `ad_unavailable` (the ad couldn't be shown).

:::warning[Old event names are still logged — for now]
Before `2.1.3` the event name was the ad type (`Interstitial_ad`, `banner_ad`,
`banner_memrec_ad`, `banner_collapsable_ad`, `rewarded_ad`, `Native`, `OpenAd_Start`,
`OpenAd_Resume`, …) with the action in `content_type`. Those events are **still logged
alongside the new ones** so existing dashboards keep working, and they will be removed in a
later release. Move your dashboards to the new events. Until then, expect roughly twice
the event volume from ads.
:::

Filter logs by tag to see analytics + everything else the SDK logs:

```bash
adb logcat | grep "Monetization"
adb logcat | grep "AnalyticsTag"     # every event with its parameters
```

## Consent (GDPR/CCPA via UMP)

:::tip[Using the startup flow? You're nearly done]
The [Startup Flow](/xml-sdk/startup-flow) runs the whole consent step for you — asks
Google whether a form is needed, loads it under a timeout, shows it, and reports the
outcome — and then your app carries on. Read on if you drive consent yourself, or for the
Privacy settings entry, which every app needs.
:::

`AdsConsentManager` wraps Google's User Messaging Platform (UMP):

```kotlin
val consent = AdsConsentManager(context)
```

### Two ways to show the form

| | Calls | Use when |
|---|---|---|
| **Load and show now** | `showGDPRConsent(activity, isTest) { error -> }` | You want the form at this moment. One call asks Google whether the user needs a form and, if so, loads and shows it |
| **Preload, show later** | `preLoadConsent(activity, isTest)` early, then `showPreLoadGDPRConsent(activity, isTest) { ok -> }` | You want the form ready — the info *and* the form loaded in the background — and shown instantly later |

Neither is deprecated; pick by when you want the form on screen.

**Preload, show later** in detail:

- `preLoadConsent(activity, isTest, onComplete?)` asks Google whether a form is needed and,
  if one is required, **also loads it** and keeps it ready. It shows nothing. Calling it again
  while a preload is running just waits for it. The optional callback gets `true` when the
  info is updated and, if a form is required, loaded; `false` when the request or load failed.
- The loaded form lives for the whole process and is **shared by every `AdsConsentManager`
  instance**, so any screen can show a form that another created.
- `showPreLoadGDPRConsent` is safe in any state:

  | State when you call it | What happens |
  |---|---|
  | Form already preloaded | Shown instantly |
  | Preload still running | Waits for it, then shows |
  | Preload finished but no form was loaded (not required, or the load failed) | Google loads and shows it now, if it is required |
  | `preLoadConsent` was never called | Does the whole `showGDPRConsent` flow |

  Its callback gets `true` when nothing was needed or the user finished the form, `false`
  when loading or showing failed or the screen was already gone. Read `canRequestAds` afterwards.
  `isTest` only matters in the last row; otherwise the test setup was applied by `preLoadConsent`.

### The pieces the startup flow uses

| Member | What it does |
|---|---|
| `requestConsentInfo(activity, isTest) { updated -> }` | Asks Google whether this user needs a consent form (region, previous choice). Non-interactive. `true` = the info was updated, `false` = the request failed. Run it **before** `showFormIfRequired` |
| `showFormIfRequired(activity, loadTimeoutMs) { outcome -> }` | Shows the form only if one is required. Loading is capped at `loadTimeoutMs`, and a form that missed the cap is **never shown late**. Once the form is on screen it isn't timed. Calls back once with a `FormOutcome` |
| `status` | `ConsentStatus`: `UNKNOWN`, `NOT_REQUIRED`, `REQUIRED` or `OBTAINED` |
| `canRequestAds` | Google's own answer, read live. It can be `false` until the consent info has been requested |
| `reset()` | Clears the saved consent state, for testing |

`FormOutcome` values: `NOT_REQUIRED` (no form was needed), `COMPLETED` (the user
finished the form, accepting or declining), `TIMED_OUT` (the form couldn't load in time,
so nothing was shown) and `FAILED`.

Google's consent SDK does **not** tell you whether the user accepted or declined
personalization. `OBTAINED` only means they completed the form.

```kotlin
val consent = AdsConsentManager(this)

consent.requestConsentInfo(this, isTest = false) { _ ->
    consent.showFormIfRequired(this, loadTimeoutMs = 8_000L) { outcome ->
        Log.d(TAG, "consent: $outcome status=${consent.status} canRequestAds=${consent.canRequestAds}")
        // Now decide about ads — see "Order of operations" below.
    }
}
```

:::warning[isTest is a test switch]
`isTest = true` resets the saved consent, forces an EEA test geography on this device and
registers it as a UMP test device (it logs `UMP test device id: …`), so the form appears on
every launch. Pass it deliberately for local testing only. Never write
`isTest = BuildConfig.DEBUG` into code that others will run: every debug build would reset
consent each time.
:::

### Privacy settings entry

In the EEA/UK and some US states the app must offer a way to **reopen the consent form**.
When `isPrivacyOptionsRequired` is `true`, show a "Privacy settings" row (for example in
Settings) and open the form from it:

```kotlin
val ads = AdMobManager.getInstance(application)

if (ads.isPrivacyOptionsRequired) {
    privacyRow.setOnClickListener {
        ads.showPrivacyOptionsForm(this) { error -> /* null = shown and closed fine */ }
    }
}
```

Both exist on `AdMobManager` and on `AdsConsentManager`. The `AdMobManager` version does
one more thing: if ads were held back by consent and the user now allows them, it
**initializes the ads SDK right after the form closes** (see below). Valid once the
consent info has been requested, which the startup flow does.

## Order of operations

1. Consent — ask Google, then show the form if required (`AdsConsentManager`, or the startup flow)
2. Initialize the ad SDK (`AdMobManager.initializeAds()`, or `initWithRemoteConfig` without `setDeferAdsInit`)
3. Load ads

Initialize ads **after** the consent step, not before: initializing also starts every
mediation adapter. That is what `setDeferAdsInit(true)` is for — see
[Startup Flow](/xml-sdk/startup-flow#what-setdeferadsinit-does).

**Consent gates ads initialization, never the flow.** When the startup flow ran its
consent step, `initializeAds()` starts the ads SDK only if Google's `canRequestAds()` is
`true`; otherwise it calls `onInitializationFailed` and you carry on without ads. The gate is
skipped when the consent step was skipped or the startup flow isn't used — if you drive
consent yourself, check `consent.canRequestAds` before step 2. Full details, including how
ads start later after the user changes their choice, are in
[Startup Flow → Consent gates ads, never the flow](/xml-sdk/startup-flow#consent-gates-ads-never-the-flow).
