---
sidebar_position: 2
title: Getting Started
---

# Getting Started

## 1. Add the dependency

The SDK is published to an internal Maven repo (not Maven Central / JitPack).
Add it to `settings.gradle.kts`:

```kotlin title="settings.gradle.kts"
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("sftp://172.16.3.122:22/home/altaf/maven-repo")
            credentials {
                username = System.getenv("OZI_MAVEN_USER") ?: providers.gradleProperty("ozi.maven.user").orNull
                password = System.getenv("OZI_MAVEN_PASSWORD") ?: providers.gradleProperty("ozi.maven.password").orNull
            }
        }
    }
}
```

:::info[Get the credentials from your lead]
The real username/password aren't published here — ask your team lead or check
the internal secrets doc, then put them in your **own**
`~/.gradle/gradle.properties` (never commit them to a project repo):

```properties title="~/.gradle/gradle.properties"
ozi.maven.user=...
ozi.maven.password=...
```
:::

Then in the app module:

```kotlin title="app/build.gradle.kts"
dependencies {
    implementation("com.ozi.admob:ads:2.1.12") // check the latest published version with your lead
}
```

Add the ProGuard rules the SDK needs downstream:

```pro title="app/proguard-rules.pro"
-keep class kotlin.jvm.internal.** { *; }
-dontwarn com.facebook.infer.annotation.Nullsafe$Mode
-dontwarn com.facebook.infer.annotation.Nullsafe
```

:::warning[minSdk 24, and no legacy ads dependency]
This SDK line requires `minSdk = 24` (the Next-Gen GMA SDK's floor — 23 on the
legacy `1.4.x` line). It also cannot coexist with
`com.google.android.gms:play-services-ads` in the same APK — if any other
dependency pulls that in transitively, exclude it:

```kotlin title="app/build.gradle.kts"
configurations.configureEach {
    exclude(group = "com.google.android.gms", module = "play-services-ads")
    exclude(group = "com.google.android.gms", module = "play-services-ads-lite")
}
```
:::

### Which Next-Gen SDK version this pulls in

`com.ozi.admob:ads:2.1.12` depends on Google's
`com.google.android.libraries.ads.mobile.sdk:ads-mobile-sdk:1.7.0` — that's
the actual ad-serving SDK underneath this facade (it was `1.5.0` in `2.1.2`).
You don't declare it yourself (it comes in transitively via `api(...)` in the
library), but you need this number when picking mediation adapters — see below.

The same release also brings Google's consent library (User Messaging Platform
`4.0.0`) and Play's in-app update library (`2.1.0`); you don't declare either.

### Picking mediation adapter versions

If you add any mediation network (AppLovin, Meta, Unity Ads, etc.), the
version you pick has to be compatible with the Next-Gen SDK underneath —
picking an adapter version at random is the single most common cause of a
mediation network that "initializes" but never actually serves an ad.

:::warning[Adapters version against the *legacy* SDK number, not `ads-mobile-sdk`'s]
Every mediation adapter's own changelog states a minimum requirement like
*"requires Google Mobile Ads SDK 22.x or higher"* — that version number is
from the **legacy** `play-services-ads` numbering scheme, not the Next-Gen
`ads-mobile-sdk` version (`1.7.0`) this SDK actually uses. Google doesn't
publish a separate Next-Gen-specific compatibility table — Next-Gen SDK
ships the classes adapters expect as a forward-compatible stand-in for the
legacy SDK, and there's no simple "1.7.0 = legacy X.Y.Z" conversion to look
up. Don't try to match version *numbers* across the two schemes — they're
unrelated.
:::

What actually works, in order:

1. **Always keep the `play-services-ads`/`play-services-ads-lite` exclude above** — every mediation adapter you add will try to pull the legacy SDK back in transitively, and it will silently coexist-crash or duplicate-symbol-fail if you don't.
2. **Use the versions in the [standard list](#standard-mediation-networks) below, or newer.** Adapter maintainers keep them forward-compatible with the current Next-Gen SDK going forward; older adapter versions predating Next-Gen SDK support are the ones actually at risk, not newer ones. Google's adapter changelogs also state which Next-Gen SDK version each release was built and tested with — the table below carries that.
3. **Verify empirically, not by reading version numbers** — Google's own guidance for Next-Gen mediation is to check this at runtime rather than trust a compatibility table that doesn't exist:
   ```kotlin
   MobileAds.initialize(context, InitializationConfig.Builder(appId).build()) { status ->
       status.adapterStatusMap.forEach { (adapterClass, adapterStatus) ->
           Log.d("Mediation", "$adapterClass -> ${adapterStatus.initializationState}, ${adapterStatus.description}")
       }
   }
   // After an ad loads:
   Log.d("Mediation", "Served by: ${ad.responseInfo?.mediationAdapterClassName}")
   ```
   If an adapter's `initializationState` never reaches ready, or `mediationAdapterClassName` never shows that network even though it's configured, that adapter version isn't actually compatible — try the latest release of that adapter before assuming the network itself is the problem.

   The SDK already prints the first half for you: look in Logcat for `mediation adapters initialized in … ms:` followed by each adapter's state and how long it took. Adapters initialize in the background, so a slow one never delays your ads — see [Startup Flow](/xml-sdk/startup-flow#ads-are-ready-as-soon-as-the-sdk-is).
4. **Before adding a network that isn't in the list below, confirm it has a Next-Gen adapter at all** — not every mediation partner has shipped one. An adapter whose changelog never names a Next-Gen SDK version hasn't been verified against it. Check the [mediation network list](https://developers.google.com/admob/android/choose-networks) before committing to a network for a live app.

### Standard mediation networks

Every Ozi project should include these networks, at these versions — the set the
team has standardized on for the Next-Gen line:

```kotlin title="app/build.gradle.kts"
dependencies {
    implementation("com.google.ads.mediation:vungle:7.8.0.0")
    implementation("com.google.ads.mediation:facebook:6.22.1.0")
    implementation("com.google.ads.mediation:mintegral:17.2.21.0")
    implementation("com.google.ads.mediation:pangle:8.4.0.5.0")
    implementation("com.google.ads.mediation:unity:4.21.0.0")
    implementation("com.unity3d.ads:unity-ads:4.22.0")                 // Unity's own SDK
    implementation("com.google.ads.mediation:applovin:13.7.0.0")
    implementation("com.google.ads.mediation:fyber:8.5.1.0")           // DT Exchange
    implementation("com.google.ads.mediation:moloco:4.14.1.0")
    implementation("com.google.ads.mediation:inmobi:11.5.1.0")
}
```

| Network | Adapter | Google's changelog: built and tested with Next-Gen | Extra Maven repository |
|---|---|---|---|
| Liftoff Monetize (Vungle) | `vungle:7.8.0.0` | `1.6.0` | none |
| Meta Audience Network | `facebook:6.22.1.0` | `1.7.0` | none |
| Mintegral | `mintegral:17.2.21.0` | `1.6.0` | **yes** — Mintegral's |
| Pangle | `pangle:8.4.0.5.0` | `1.6.0` | **yes** — Pangle's |
| Unity Ads | `unity:4.21.0.0` (+ `unity-ads:4.22.0`) | `1.5.0` | none |
| AppLovin | `applovin:13.7.0.0` | `1.6.0` | none |
| DT Exchange (Fyber) | `fyber:8.5.1.0` | `1.6.0` | none |
| Moloco | `moloco:4.14.1.0` | `1.6.0` | none |
| InMobi | `inmobi:11.5.1.0` | `1.6.0` | none |

"Built and tested with" is the line in each adapter's changelog on Google's
mediation pages, not a minimum requirement — this SDK is on Next-Gen `1.7.0`, and
the runtime check above is what actually confirms an adapter works. These are
the versions as of this SDK release: adapters move independently, so before
changing one, read its page on the
[official AdMob mediation site](https://developers.google.com/admob/android/mediation).

:::tip[Meta is now a normal member of the list]
Earlier docs flagged Meta Audience Network as having no Next-Gen adapter. Its
`6.22.1.0` changelog now says it was built and tested with Next-Gen `1.7.0` — the
same version this SDK uses — so it needs no special handling. Verify it at runtime
like any other network.
:::

:::warning[Google's pages tell you to add play-services-ads — don't]
Every network page on Google's site is written for the *legacy* SDK and starts with
`implementation("com.google.android.gms:play-services-ads:...")`. Skip that line and
keep the `play-services-ads` / `play-services-ads-lite` exclude from the top of this
page. Only the adapter lines are needed.
:::

**Mintegral and Pangle each need their own Maven repository** in addition to the
adapter dependency. Add them to the **existing** `dependencyResolutionManagement`
block from step 1 above, not a separate `allprojects { repositories { ... } }`
block. This project's `repositoriesMode` is set to `FAIL_ON_PROJECT_REPOS`, which
specifically *rejects* per-module repository declarations like `allprojects` — the
centralized block is the only place a new repository can go:

```kotlin title="settings.gradle.kts"
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        maven { url = uri("https://artifact.bytedance.com/repository/pangle/") }                            // Pangle adapter
        maven { url = uri("https://dl-maven-android.mintegral.com/repository/mbridge_android_sdk_oversea") } // Mintegral adapter
        maven {
            url = uri("sftp://172.16.3.122:22/home/altaf/maven-repo")
            credentials { /* … */ }
        }
    }
}
```

Only add the lines for the networks you include. The other adapters in the list
resolve from Google Maven or Maven Central, which the block already has.

## 2. Manifest

```xml title="AndroidManifest.xml"
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

<application>
    <meta-data
        android:name="com.google.android.gms.ads.APPLICATION_ID"
        android:value="ca-app-pub-XXXXXXXX~YYYYYYYY" />
    <property
        android:name="android.adservices.AD_SERVICES_CONFIG"
        android:resource="@xml/gma_ad_services_config"
        tools:replace="android:resource" />
</application>
```

The manifest entry is still required even though the Next-Gen SDK takes the app
ID in code (next step) — the UMP consent SDK reads it from here.

## 3. Initialize

### Recommended: Remote Config and the startup flow

Two small pieces: start Remote Config in your `Application`, and run the
[Startup Flow](/xml-sdk/startup-flow) from the splash screen. The flow waits for
Remote Config, offers an in-app update if there is one, shows the consent form if
needed, and then calls you back — and *you* initialize ads in that callback.

```kotlin title="MyApplication.kt"
class MyApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        AdMobManager.getInstance(this)
            .setPremium(false)
            .setDeferAdsInit(true)          // ads are initialized after consent, in the splash callback
            .initWithRemoteConfig(
                appId = "ca-app-pub-XXXXXXXX~YYYYYYYY", // same value as the manifest entry
                isDebug = BuildConfig.DEBUG,
                defaults = RemoteConfigDefaults.Companion.Builder()
                    .setAdConfigurationAsset(this, "default_ad_configuration.json")  // or the four split files: see Remote Config → Split parameters
                    .setNavigationConfigurationAsset(this, "default_navigation_configuration.json")
                    .build()
            )
    }
}
```

```kotlin title="SplashActivity.kt"
val ads = AdMobManager.getInstance(application)

ads.startup.start(this) { result ->
    if (isFinishing || isDestroyed) return@start
    // The callback always arrives. initializeAds() starts ads only if consent allows it.
    ads.initializeAds(
        onInitializationComplete = { /* load the app-open ad, then continue the splash */ },
        onInitializationFailed = { /* continue without ads (also called when consent doesn't allow ads yet) */ }
    )
}
```

Note the leading `appId` parameter — the Next-Gen SDK takes the app ID
programmatically rather than reading it from the manifest, so the no-`appId`
overloads of `initialize`/`initWithRemoteConfig` exist only to throw
`IllegalStateException` pointing back here.

:::warning[setDeferAdsInit(true) needs initializeAds()]
`setDeferAdsInit(true)` stops `initWithRemoteConfig` from initializing the ads SDK. If
nothing calls `initializeAds()` afterwards — normally the startup callback — ads are
never initialized. Why it exists, and when to leave it `false`, is on the
[Startup Flow](/xml-sdk/startup-flow#what-setdeferadsinit-does) page.
:::

See [Remote Config](/xml-sdk/remote-config) for the full JSON schema, shipping your
own default JSON, and per-placement/point control.

### Simple path: Remote Config without the startup flow

Skip `setDeferAdsInit` and the splash call. `initWithRemoteConfig` initializes ads
immediately, applies the bundled defaults at once, then fetches the real
`ad_configuration` parameter and re-applies. Load the navigation config yourself once
the fetch completes:

```kotlin title="MyApplication.kt"
AdMobManager.getInstance(this)
    .setPremium(false)
    .initWithRemoteConfig(
        appId = "ca-app-pub-XXXXXXXX~YYYYYYYY",
        isDebug = BuildConfig.DEBUG
    ) { success ->
        // The bundled defaults are already active even if the fetch failed or timed out.
        NavigationFlowManager.getInstance(this).loadFromRemoteConfig()   // only if you use navigation
    }
```

You then handle consent and updates yourself — see
[Analytics & Consent](/xml-sdk/analytics-consent) and
[In-App Updates](/xml-sdk/app-update).

### Alternative: manual configuration (no Remote Config)

Still available if a project genuinely doesn't want Remote Config — set
everything through fluent setters, then call plain `initialize`:

```kotlin
val adMobManager = AdMobManager.getInstance(application)
    .setAppOpenAdResumeId("ca-app-pub-3940256099942544/9257395921")
    .setAppOpenAdStartId("ca-app-pub-3940256099942544/9257395921")
    .setShouldShowResumeAd(true)
    .setInterstitialAdMaxTime(20)
    .setInterstitialAdMinTime(10)
    .setInterstitialCounter(2)
    .setOpenAdResumeTime(5)
    .setPremium(false)

adMobManager.initialize(appId = "ca-app-pub-XXXXXXXX~YYYYYYYY") {
    adMobManager.appOpenAdLoader.loadAppOpenAd(this) { }
}
```

## 4. Consent (UMP)

The [startup flow](/xml-sdk/startup-flow) handles consent for you: it asks Google
whether a form is needed, loads it under a timeout, shows it, and carries on whatever
the outcome. Without it, use `AdsConsentManager` directly:

```kotlin
val consent = AdsConsentManager(this)
consent.requestConsentInfo(this, isTest = false) { _ ->
    consent.showFormIfRequired(this, loadTimeoutMs = 8_000L) { outcome ->
        // initialize ads either way
    }
}
```

The full API, the test switch and the older methods are on
[Analytics & Consent](/xml-sdk/analytics-consent).

## 5. You're set up — what's next

- [Startup Flow](/xml-sdk/startup-flow) — Remote Config, update check and consent in one callback
- [Ad Formats](/xml-sdk/ad-formats) — wire up each ad type at the spots your app needs them
- [Navigation Configuration](/xml-sdk/navigation-configuration) — if this app has a splash → onboarding → main journey
- [In-App Updates](/xml-sdk/app-update) — switch Play updates on or off from Remote Config
- [Analytics & Consent](/xml-sdk/analytics-consent) — event catalogue and the consent API
