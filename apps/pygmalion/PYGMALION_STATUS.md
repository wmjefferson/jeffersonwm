# Pygmalion Status & Technical Snapshot

## Snapshot

- **App**: `Pygmalion`
- **Type**: Native Google TV Wake-Up Alarm & Media Streaming Hub
- **Version**: `1.0.0`
- **Repo Path**: `C:\Users\wmjef\Desktop\Precious Box\Dotcoms\jeffersonwm\apps\pygmalion`
- **Package**: `com.jeffersonwm.pygmalion`
- **Target OS**: Google TV / Android TV (minSdk 26, targetSdk 36, compileSdk 36)
- **Local Dev Port**: `8055`
- **Production URL**: `https://pygmalion.jeffersonwm.com`
- **Target Hardware**: TCL Google TV (4K / 1080p D-Pad Navigation)
- **Artifact**: `android/app/build/outputs/apk/debug/app-debug.apk` (16.8 MB)

---

## Architecture & Subsystems

```
┌────────────────────────────────────────────────────────────┐
│                    Google TV App (Android)                 │
│                                                            │
│  [ AlarmManager ]  ──>  [ AlarmReceiver ]                  │
│   (setAlarmClock)             │                            │
│                               ▼                            │
│                   ┌───────────────────────┐                │
│                   │   Power & Wake Lock   │                │
│                   │ (ACQUIRE_CAUSES_WAKEUP)│                │
│                   └───────────┬───────────┘                │
│                               │                            │
│           ┌───────────────────┴───────────────────┐        │
│           ▼                                       ▼        │
│  [ AlarmActivity ]                     [ AlarmAudioService ]│
│  - Jetpack Compose for TV              - Media3 / ExoPlayer│
│  - Fullscreen Wallpaper / Dimmer       - Volume Ramp (30s) │
│  - Live Time & Date Display            - Audio Focus       │
│  - D-Pad Dismiss & Snooze (9m)                             │
└────────────────────────────────────────────────────────────┘
                              ▲
                              │ HTTP / LAN
┌─────────────────────────────┴──────────────────────────────┐
│                Media & Web Hub (server.ts)                 │
│                                                            │
│  - Static Asset Delivery: /media/audio, /media/wallpapers  │
│  - API Endpoints: /api/media, /api/status                  │
│  - Web Dashboard: Port 8055                                │
└────────────────────────────────────────────────────────────┘
```

---

## What Has Been Completed in v1.0.0

### 1. Android TV Core & Wake Engine
- **Standby Wake System**: Configured `AlarmManager.setAlarmClock()` to pierce Android TV deep sleep / standby without being throttled by Doze.
- **Display Ignition**: Implemented `ACQUIRE_CAUSES_WAKEUP` screen wake locks alongside window flags `setShowWhenLocked(true)`, `setTurnScreenOn(true)`, and `FLAG_KEEP_SCREEN_ON`.
- **Power Recovery**: Built `BootReceiver` listening for `BOOT_COMPLETED` and `QUICKBOOT_POWERON` to automatically restore scheduled alarms across TV reboots.
- **TV Leanback Compatibility**: Declared `android.software.leanback` and `android.hardware.touchscreen` flags to guarantee full compatibility with Google TV Play Store and sideloaded TV launchers.

### 2. Audio Engine (Jetpack Media3 / ExoPlayer)
- **Foreground Audio Service**: `AlarmAudioService` runs with `mediaPlayback` foreground type to ensure continuous playback.
- **Dual Source Support**: Supports streaming audio over HTTP/HTTPS from the local or hosted server with graceful fallback to bundled audio (`res/raw/default_alarm.wav`).
- **Gentle Volume Ramping**: Automated coroutine volume fader that transitions audio from 5% to 100% over a configurable window (default 30 seconds).

### 3. Jetpack Compose for TV Interface (10-Foot UI)
- **Settings Activity (`MainActivity.kt`)**:
  - D-Pad controllable time adjustments (+/- 1 hr, +/- 5 min).
  - Alarm toggle switch (Active / Inactive).
  - Audio source toggle (Website Stream vs. Local Audio).
  - Immediate "Test Alarm Now" trigger to test wallpaper and music without waiting for scheduled time.
- **Wake-Up Alarm Activity (`AlarmActivity.kt`)**:
  - High-res fullscreen wallpaper with dark gradient overlay for contrast.
  - Large-format typography for time (110sp), AM/PM (38sp), and day/date (28sp).
  - Remote-friendly D-pad action buttons: "DISMISS ALARM" and "SNOOZE 9 MIN".

### 4. Media & API Hub (`server.ts`)
- Built Express-based service serving media directly on port `8055`.
- Endpoints:
  - `GET /api/status`: System health and server time synchronization.
  - `GET /api/media`: Unified payload of audio, wallpapers, and video assets.
  - `GET /api/media/audio`: Audio track playlist for alarm selection.
  - `GET /api/media/wallpapers`: Wallpaper library for wake screens.
- Web dashboard at root `/` to monitor media asset counts and preview files.

### 5. Repository & Monorepo Integration
- Placed cleanly in `jeffersonwm/apps/pygmalion`.
- Created `pygmalion.code-workspace` pointing to project and `other/notes`.
- Integrated with `finish-stamp.mjs` for standardized release stamping.
- Added `pygmalion` to `jeffersonwm/reserved-urls.txt`.
- Built debug APK `app-debug.apk` (16.8 MB) using Gradle 9.1.0 with Android SDK 36.

---

## Upcoming Milestones / Issues for GitHub Project

- [ ] **Issue #1: Media Asset Ingestion & Selection**
  - Drop initial custom audio and 4K wallpapers into `public/media`.
  - Add wallpaper preview selector in `MainActivity` TV UI.
- [ ] **Issue #2: 4K Emulator Validation**
  - Verify layout scaling and remote D-pad focus outlines on Android TV 4K AVD.
  - Validate text contrast and button focus animations.
- [ ] **Issue #3: TV Standby Wake Verification (TCL Hardware)**
  - ADB sideload to physical TCL TV.
  - Test wake behavior from Quick Start standby mode.
