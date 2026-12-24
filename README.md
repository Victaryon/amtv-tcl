<p align="center"><img src="docs/icon.png" width="96" alt="AMTV"></p>

# AMTV for Android TV and Google TV

**English** · [Português](README.pt-BR.md)

An **unofficial** app to listen to Apple Music on a TV with the remote. This is a modified version of
[AMTV by megarohas](https://github.com/megarohas/apple-music-android-tv), tested on a TCL 65C6K (Google TV, Android 14).

> An independent project, not affiliated with Apple. You need an Apple Music subscription. Music plays through Apple's
> own web player (music.apple.com); nothing is circumvented.

## What differs from the original

- A side menu with the library's sections instead of the top tabs
- "Who's listening?": up to four Apple accounts, each with its own data
- Music keeps playing while another app is open
- Song queue, larger lyrics, search with its own keyboard
- Settings for shuffle, repeat, sound quality, autoplay, sleep timer and lyrics
- Screens open faster

The Radio tab is gone. Some new texts may show in English in some languages.

## Install

You need a TV with **Android TV or Google TV, Android 10 or newer**. Roku TVs won't work; Fire TV is untested.

1. Download **[amtv.apk](../../releases/latest/download/amtv.apk)** on a phone or computer.
2. Send it to the TV (LocalSend, Send Files to TV or a USB stick).
3. Open it with a file manager on the TV and choose **Install**; allow "unknown sources" if asked.
4. Open **AMTV** and sign in with your Apple ID, on Apple's own page.

If the original AMTV is installed, uninstall it first: same identifier, different signature.

**With ADB:** `adb connect TV-IP:5555`, then `adb install amtv.apk`.

## Limits

- The sound quality of Apple's web player: no Lossless, no Dolby Atmos.
- No automatic updates: install a newer APK over the old one.

## Build

`make` (see the [Makefile](Makefile)): Android SDK build-tools and JDK 17, no Gradle.

## License

[MIT](LICENSE), as the original. Copyright (c) 2026 megarohas. See also the [NOTICE](NOTICE).
Apple and Apple Music are trademarks of Apple Inc.
