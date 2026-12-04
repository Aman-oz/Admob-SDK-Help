/**
 * XML SDK (com.ozi.admob:ads) release notes — the single source for both the
 * home-page "What's new" popup and the /changelog page.
 *
 * Add a new release at the TOP of RELEASES; the popup then reappears once for
 * everyone because it keys off the latest version string. Entries come from
 * the SDK repo's tagged releases (v2.0.1, v2.0.2, v2.0.4, v2.0.5, v2.1.2, v2.1.3,
 * v2.1.10, v2.1.11) and the current 2.1.12 build. Versions that were never tagged are not listed on their own:
 * 2.1.2 below covers everything since v2.0.5 (including 2.1.0-rc1 and 2.1.1), and
 * 2.1.10 covers everything since v2.1.3 (2.1.4 to 2.1.9 were interim builds).
 */

export const CHANGE_TYPES = {
  new: {label: 'New', color: 'var(--ozi-format-interstitial)', bg: 'var(--ozi-format-interstitial-bg)'},
  fix: {label: 'Fixed', color: 'var(--ozi-format-native)', bg: 'var(--ozi-format-native-bg)'},
  improved: {label: 'Improved', color: 'var(--ozi-format-banner)', bg: 'var(--ozi-format-banner-bg)'},
  dependency: {label: 'Dependency', color: 'var(--ozi-format-app-open)', bg: 'var(--ozi-format-app-open-bg)'},
};

export const RELEASES = [
  {
    version: '2.1.12',
    date: '2026-12-04',
    nextGen: '1.7.0',
    summary:
      'eCPM floors for every ad placement, the ad configuration split into four smaller Firebase parameters, and an ads_enabled switch that can be turned back on.',
    changes: [
      {
        type: 'new',
        title: 'eCPM floors: high, medium, standard',
        body:
          'Each placement can list up to three ad units (adId_high, adId_medium, adId). Every load tries them in that order and uses the first that fills; a floor that keeps failing is skipped for floor_cooldown_min. Works for every format with no code change.',
        to: '/xml-sdk/ecpm-floors',
      },
      {
        type: 'new',
        title: 'Ad configuration split into four parameters',
        body:
          'The debug block, the release block, and a native ad design for each can be separate Firebase parameters with their own in-app defaults. The combined ad_configuration still works, each piece falls back on its own, and apps sharing a Firebase project can rename the parameters.',
        to: '/xml-sdk/remote-config#split-parameters-four-smaller-jsons',
      },
      {
        type: 'improved',
        title: 'ads_enabled can be turned back on',
        body:
          'The remote kill switch is tracked apart from the user\'s premium status and re-read on every config apply, so a later config with ads_enabled true brings ads back without a restart.',
        to: '/xml-sdk/frequency-premium-controls',
      },
      {
        type: 'new',
        title: 'ad_floor parameter and ad_floor_failed event',
        body:
          'Every ad event, revenue included, carries ad_floor (high, medium or standard). ad_floor_failed marks a floor that failed while a lower one is tried; ad_failed now means every floor failed.',
        to: '/xml-sdk/analytics-consent#ad-events',
      },
      {
        type: 'new',
        title: 'adIdsFor, destroyForPlacement and a timed loadAppOpenAd',
        body:
          'adIdsFor(key) lists a placement\'s floors, destroyForPlacement(key) clears an interstitial placement on every floor, and loadAppOpenAd(context, timeoutMillis) gives the splash waterfall one deadline.',
        to: '/xml-sdk/ecpm-floors#what-changes-in-your-code',
      },
    ],
    headsUp: {
      title: 'Older apps only read the combined parameter',
      body:
        'If you move to the split parameters, keep the combined ad_configuration published until every app older than 2.1.12 is gone. Also, isPremium = false no longer overrides a remote ads_enabled: false.',
      to: '/xml-sdk/overview#upgrading-from-2111',
    },
  },
  {
    version: '2.1.11',
    date: '2026-11-28',
    nextGen: '1.7.0',
    summary:
      'Open the premium screen in place of some interstitials from Remote Config, a fix for interstitials that stopped loading after one failed request, and fuller ad analytics.',
    changes: [
      {
        type: 'new',
        title: 'Premium screen in place of an interstitial',
        body:
          'Every Nth showAdWithTimeAndCounter can open your premium screen instead of the ad, and optionally also when the ad cannot be shown. Controlled by inter_premium_every_n, inter_premium_on_ad_fail and inter_premium_max_per_session, plus setInterstitialPremiumLauncher in the app. Off by default.',
        to: '/xml-sdk/frequency-premium-controls#premium-screen-in-place-of-an-interstitial',
      },
      {
        type: 'fix',
        title: 'Interstitials no longer stop loading after one failure',
        body:
          'One failed preload (no fill, a network blip) left the ad unit marked as loading for the rest of the process, so it never requested another interstitial. A failure now releases the unit, and a show that is waiting stops at once instead of holding its dialog until the timeout.',
        to: '/xml-sdk/troubleshooting#interstitials-stop-loading-after-one-failed-request',
      },
      {
        type: 'improved',
        title: 'Fuller ad analytics',
        body:
          'New ad_failed_to_show for full-screen ads, and app open now logs ad_loaded, ad_failed and ad_clicked. ad_revenue_sdk carries placement, point and screen, and the ad\'s own currency instead of always USD. Native ads log ad_impression instead of ad_shown.',
        to: '/xml-sdk/analytics-consent#ad-events',
      },
      {
        type: 'new',
        title: 'inter_premium_shown event',
        body:
          'Logged whenever the premium screen opens in place of an interstitial, with the usual ad parameters and a reason of slot or ad_unavailable.',
        to: '/xml-sdk/analytics-consent#premium-screen-event',
      },
    ],
    headsUp: {
      title: 'Native ad_shown became ad_impression',
      body:
        'Native ads now log ad_impression, as banners do, where 2.1.3 to 2.1.10 logged ad_shown. Move any native report or audience to the new name. The old legacy event still arrives for now.',
      to: '/xml-sdk/overview#upgrading-from-2110',
    },
  },
  {
    version: '2.1.10',
    date: '2026-11-27',
    nextGen: '1.7.0',
    summary:
      'Splash variants 0 to 5 with direct banner and native flows, a way to preload only the first ad of the journey, richer resume ad controls, and ads that are ready as soon as Google\'s SDK is. Covers everything since 2.1.3.',
    changes: [
      {
        type: 'new',
        title: 'Splash Get Started variants 0 to 5',
        body:
          'New direct variants show a banner (1) or native ad (2) with no button and continue once the ad loads or fails. The button variants are now 3 (banner), 4 (native) and 5 (button only). Any other value behaves as 1.',
        to: '/xml-sdk/navigation-configuration#splash--get-started-variants',
      },
      {
        type: 'new',
        title: 'nextAfterSplash(): preload only the first ad',
        body:
          'NavigationFlowManager.nextAfterSplash() returns where the journey goes next and which ad shows before it, using the same rules as onSplashContinue but without navigating.',
        to: '/xml-sdk/navigation-configuration#preload-only-the-first-ad-of-the-journey',
      },
      {
        type: 'improved',
        title: 'Ads are ready as soon as Google\'s SDK is',
        body:
          'initializeAds() and isAdsInitialized no longer wait for every mediation adapter. Adapters finish in the background and log how long each took, so one slow adapter cannot hold every ad back.',
        to: '/xml-sdk/startup-flow#ads-are-ready-as-soon-as-the-sdk-is',
      },
      {
        type: 'new',
        title: 'Resume ad controls',
        body:
          'setResumeAdExcludedActivities for screens that never get a resume ad, setResumeAdLoadingDialog for an overlay before the ad, and setResumeAdAutoPreload(false) to load on return instead of in the background.',
        to: '/xml-sdk/ad-formats/app-open-resume#resume-ad-options',
      },
      {
        type: 'improved',
        title: 'Resume ads load on return when nothing is preloaded',
        body:
          'If the background preload failed or is still running, the SDK now loads an ad and shows it within the timeout instead of skipping that return.',
        to: '/xml-sdk/ad-formats/app-open-resume#resume-ad-options',
      },
      {
        type: 'new',
        title: 'setInterstitialLoadTimeout',
        body:
          'Sets how long showAd, showAndLoadAd and showAdWithTimeAndCounter wait for an interstitial that is not preloaded yet. The default stays 8 seconds.',
        to: '/xml-sdk/ad-formats/interstitial#loading-dialog-and-wait-time',
      },
      {
        type: 'fix',
        title: 'Interstitial dialog settings are honoured',
        body:
          'showAd and showAdWithTimeAndCounter used to ignore dialogTimeout and dialogModel when they had to load the ad first. They now use them.',
        to: '/xml-sdk/ad-formats/interstitial#loading-dialog-and-wait-time',
      },
      {
        type: 'fix',
        title: 'Remote Config getters return your default for a missing key',
        body:
          'getRemoteBoolean, getRemoteInt, getRemoteLong and getRemoteDouble returned false or 0 for a key Firebase had no value for, hiding the default you passed. They now fall back to it.',
        to: '/xml-sdk/remote-config#custom-non-ad-keys',
      },
    ],
    headsUp: {
      title: 'Splash variant numbers moved',
      body:
        'The old variants 1, 2 and 3 (button + banner, button + native, button only) are now 3, 4 and 5. A Firebase value that is not changed keeps parsing but shows a different screen: an old 1 becomes direct + banner with no Get Started button. Update first_launch_get_started_variant and second_launch_get_started_variant, and the when in your splash.',
      to: '/xml-sdk/overview#upgrading-from-212',
    },
  },
  {
    version: '2.1.3',
    date: '2026-11-19',
    nextGen: '1.7.0',
    summary:
      'Next-Gen SDK 1.7.0, richer ad analytics, a reworked consent API, and consent that now decides whether ads start.',
    changes: [
      {
        type: 'dependency',
        title: 'Next-Gen SDK 1.5.0 \u2192 1.7.0, UMP 4.0.0',
        body:
          'Google\'s ads SDK moves to 1.7.0 and the consent library to 4.0.0. The standard mediation adapters were refreshed to match, and Meta Audience Network is now one of them.',
        to: '/xml-sdk/getting-started#standard-mediation-networks',
      },
      {
        type: 'new',
        title: 'Ad analytics: one event per action',
        body:
          'ad_loaded, ad_failed, ad_shown, ad_impression, ad_clicked and ad_dismissed, each with ad_format, ad_placement, ad_point, screen and ad_unit_id. The old event names are still logged for now.',
        to: '/xml-sdk/analytics-consent#ad-events',
      },
      {
        type: 'improved',
        title: 'Consent gates ads initialization',
        body:
          'When the startup flow ran its consent step, initializeAds() starts the ads SDK only if consent allows ad requests, and reports onInitializationFailed otherwise. showPrivacyOptionsForm starts ads later if the user changes their mind. The flow itself still always completes.',
        to: '/xml-sdk/startup-flow#consent-gates-ads-never-the-flow',
      },
      {
        type: 'improved',
        title: 'Consent API: two ways to show the form',
        body:
          'Load and show now with showGDPRConsent, or preload with preLoadConsent and show later with showPreLoadGDPRConsent. Both are supported, the preloaded form is shared across the process, and there is a Privacy settings entry.',
        to: '/xml-sdk/analytics-consent#two-ways-to-show-the-form',
      },
    ],
    headsUp: {
      title: 'Consent can now hold ads back',
      body:
        'With the startup flow and setDeferAdsInit(true), initializeAds() reports onInitializationFailed when the user has not allowed ad requests. Make sure that callback continues your flow, and add a Privacy settings entry.',
      to: '/xml-sdk/overview#upgrading-from-212',
    },
  },
  {
    version: '2.1.2',
    date: '2026-11-03',
    nextGen: '1.5.0',
    summary:
      'A one-call startup flow, in-app updates from Remote Config, journey-list navigation and banner caching. Covers everything since 2.0.5, including the interim 2.1.0-rc1 and 2.1.1 builds.',
    changes: [
      {
        type: 'new',
        title: 'Startup flow: one callback for Remote Config, update and consent',
        body:
          'ads.startup.start(...) fetches Remote Config, offers an in-app update and shows the consent form, with a time cap on every wait, then calls your app back. Pair it with setDeferAdsInit(true) and initializeAds().',
        to: '/xml-sdk/startup-flow',
      },
      {
        type: 'new',
        title: 'In-app updates, switched from Remote Config',
        body:
          'app_update_type 0 offers a flexible update, 1 an immediate one, anything else none. A background check for splash or main, a manual check with its own dialog for Settings, and customizable texts.',
        to: '/xml-sdk/app-update',
      },
      {
        type: 'improved',
        title: 'Consent never stops the ads flow',
        body:
          'Granted, declined, timed out or failed, the app carries on. The form load is capped, and a form that misses the cap is never shown late.',
        to: '/xml-sdk/analytics-consent',
      },
      {
        type: 'new',
        title: 'Navigation is now a journey list',
        body:
          'app_navigation_configuration (config_version 2) lists the screens per launch type in order, with an optional ad before any step, a separate premium_offer screen and a default JSON asset. Moving Premium means moving it in the list.',
        to: '/xml-sdk/navigation-configuration',
      },
      {
        type: 'improved',
        title: 'Banners are cached for banner_ad_refresh_time',
        body:
          'A loaded banner is reused for 15 seconds by default (it used to be four hours). Tune it from Remote Config.',
        to: '/xml-sdk/ad-formats/banner#banner-caching',
      },
    ],
    headsUp: {
      title: 'Navigation reads a new Remote Config key',
      body:
        '2.1.x reads app_navigation_configuration, not navigation_configuration. Create the new parameter and add a default_navigation_configuration.json asset. Code that builds NavigationConfig with the old *_flow fields no longer compiles.',
      to: '/xml-sdk/overview#upgrading-from-205',
    },
  },
  {
    version: '2.0.5',
    date: '2026-10-12',
    nextGen: '1.5.0',
    summary: 'Three banner size types, the rewarded ad caching fix, and Next-Gen SDK 1.5.0.',
    changes: [
      {
        type: 'new',
        title: 'Three banner size types',
        body:
          'Adaptive and collapsible banners take a new adSizeType: LARGE_ANCHORED (the default, unchanged), ANCHORED_ADAPTIVE, or INLINE_ADAPTIVE with a max height. Pick per call site.',
        to: '/xml-sdk/ad-formats/banner#banner-size-types',
      },
      {
        type: 'fix',
        title: 'Rewarded ad caching fixed',
        body:
          'A rewarded ad is now requested once per ad unit. loadAd followed by loadAndShowAd shows the warm ad instead of fetching a second one, and a late-arriving ad is kept for the next call.',
        to: '/xml-sdk/ad-formats/rewarded#how-loading-and-caching-work',
      },
      {
        type: 'dependency',
        title: 'Next-Gen SDK 1.3.1 → 1.5.0',
        body:
          'The underlying ads-mobile-sdk moved up two minor versions. Re-run the runtime mediation adapter check once after upgrading.',
        to: '/xml-sdk/getting-started#picking-mediation-adapter-versions',
      },
    ],
    headsUp: {
      title: 'Java callers: banner methods changed shape',
      body:
        'Java code that passes an onAdLoaded listener to a banner method must now also pass adSizeType and inlineMaxHeightDp before it. Kotlin trailing-lambda calls are unaffected.',
      to: '/xml-sdk/ad-formats/banner#full-api',
    },
  },
  {
    version: '2.0.4',
    date: '2026-09-15',
    nextGen: '1.3.1',
    summary: 'Separate Get Started variants for first and second launch, and a resume ad preloading fix.',
    changes: [
      {
        type: 'new',
        title: 'Get Started variant per launch type',
        body:
          'The splash now has first_launch_get_started_variant and second_launch_get_started_variant, so a first-time and a returning user can see different splash screens.',
        to: '/xml-sdk/navigation-configuration',
      },
      {
        type: 'fix',
        title: 'Resume ad preloading fixed',
        body: 'Fixed an issue in how the resume ad is preloaded.',
        to: '/xml-sdk/ad-formats/app-open-resume',
      },
      {
        type: 'improved',
        title: 'Native ad label set from the builder',
        body: 'The "Ad" label on native ads is now controlled through NativeAdBuilder.',
        to: '/xml-sdk/ad-formats/native',
      },
    ],
    headsUp: {
      title: 'The single get_started_variant key is no longer read',
      body:
        'If your navigation_configuration JSON still uses get_started_variant, move it to the two new keys, or the splash falls back to variant 0 (direct, no button).',
      to: '/xml-sdk/navigation-configuration#sample-app_navigation_configuration-json',
    },
  },
  {
    version: '2.0.2',
    date: '2026-08-27',
    nextGen: '1.3.1',
    summary: 'Native ad video starts muted, and a background-thread crash is resolved.',
    changes: [
      {
        type: 'improved',
        title: 'Native ad video starts muted by default',
        body: 'Every native load/show method takes startVideoMuted, defaulting to true. Pass false where autoplaying sound is appropriate.',
        to: '/xml-sdk/ad-formats/native',
      },
      {
        type: 'fix',
        title: 'Background-thread crash resolved',
        body: 'Resolved a crash on a background thread.',
      },
    ],
  },
  {
    version: '2.0.1',
    date: '2026-08-20',
    nextGen: '1.3.1',
    summary: 'Interstitial loader optimized.',
    changes: [
      {
        type: 'improved',
        title: 'InterstitialAdLoader optimized',
        body: 'Internal optimizations to the interstitial loader.',
        to: '/xml-sdk/ad-formats/interstitial',
      },
    ],
  },
];

export const LATEST = RELEASES[0];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-10-12' → '12 Oct 2026'. Fixed formatting so SSR and client always agree. */
export function formatReleaseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
