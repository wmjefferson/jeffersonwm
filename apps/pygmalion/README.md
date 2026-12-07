# Pygmalion

Google TV Alarm & Media System for TCL / Android TV.

## Project Structure
- `android/`: Native Android TV app (Kotlin, Jetpack Compose for TV, Media3/ExoPlayer, AlarmManager Wake Lock).
- `public/media/`: Hosted assets served to the TV app over HTTP/HTTPS:
  - `audio/`: Alarm audio tracks (MP3, AAC, FLAC)
  - `wallpapers/`: 16:9 1080p/4K wallpapers and still images
  - `video/`: Video backgrounds and ambient wake videos (MP4, WebM)
- `server.ts`: Express backend serving media and TV endpoints.

## Quick Start (Web Media Server)
```powershell
npm install
npm run dev
```

## Quick Start (Google TV App)
Open `android/` in Android Studio or compile via Gradle:
```powershell
cd android
.\gradlew.bat assembleDebug
```
Deploy to TCL Google TV via ADB:
```powershell
adb connect <TV_IP_ADDRESS>:5555
adb install -r app/build/outputs/apk/debug/app-debug.apk
```
