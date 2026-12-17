# Voxa for Mac

**Hold a key. Speak. Let go.** Clean text lands wherever your cursor is.
Use it for essays, code, and talking to your AI. You speak about 3x faster than you type.

Voxa was created by **bennettc** ([@bennettc1213](https://github.com/bennettc1213)). This is a community macOS port of [the original project](https://github.com/bennettc1213/voxa). The original Windows app lives there.

## Credit and thanks

Thank you, bennettc, for building Voxa and sharing it for free. The whole app is a joy to use, and it is clear a lot of care went into it. The UI is simple and lives in one file. The features are thoughtful: hands-free double-tap lock, backtrack ("2, actually 3"), Command Mode, styles, a dictionary, and snippets. Because you bring your own Groq key, it stays free for everyone. Every product decision and feature here is bennettc's. This fork only adds the Mac plumbing. If you like Voxa, please [star the original repo](https://github.com/bennettc1213/voxa), and send Windows feedback and feature ideas there.

## [⬇ Download for Mac](../../releases/latest)

Open the latest release and download the right file under *Assets*:

- **Voxa-Mac-arm64.dmg** for Apple Silicon (M1 and newer)
- **Voxa-Mac-x64.dmg** for Intel Macs

Requires macOS 13 or newer. A release may not be published yet. If you don't see one, you can [build it yourself](#build-it-yourself).

## Features

Hold to talk · Hands-free (double-tap to lock) · Auto clean-up · Backtrack ("2, actually 3") · Smart lists · Voice commands ("new line", "press enter") · Command Mode ("Hey Voxa, make this formal") · Styles · Dictionary · Snippets · Any language · Mic picker · Usage bar

## Setup on Mac (2 minutes)

1. **Install.** Open the DMG and drag Voxa to Applications.
2. **First launch.** The app isn't notarized, so right-click Voxa.app and choose **Open**. Or run `xattr -dr com.apple.quarantine /Applications/Voxa.app`.
3. **Allow Accessibility and Microphone** when asked. Accessibility lets Voxa hear your talk key and paste at your cursor.
4. **Paste a free Groq key** into Settings. Get one at [console.groq.com/keys](https://console.groq.com/keys).
5. **Pick your talk key.** Right Option is the default. To use the Fn (🌐) key instead, click **Use Fn (🌐) key**, then set System Settings › Keyboard › "Press 🌐 key to" → **Do Nothing**.
6. **Hold the key, speak, release.** Your text pastes at the blinking cursor in any app.

Closing the window keeps Voxa running in the menu bar. Choose how it behaves in Settings › Menu bar: show or hide the menu bar icon, when the Dock icon appears (only while the window is open, always, or never), whether the window opens at start, and open at login.

## What's different on Mac

- **A small Swift helper** (`mac/voxa-helper.swift`) replaces the PowerShell parts. It handles the global talk key, mic recording, and paste at cursor.
- **Same UI and features** as the Windows app. The Electron code is shared.
- **A floating pill** shows while you record.
- **Menu bar mode.** Voxa lives in the menu bar with your talk-key status, styles, Settings and Quit. The Dock icon can hide when the window is closed.
- **Fn / Globe key support** as a talk key.
- **A debug log** at `~/.voxa/helper.log`. It never logs your text.
- **Local Whisper** (optional): `brew install whisper-cpp`, then put a model at `~/whisper/ggml-base.en.bin`.

## Troubleshooting

- **The talk key does nothing.** Open System Settings › Privacy & Security › Accessibility. Remove Voxa and add it again. After installing a new build you need to do this, because the ad-hoc signature changes.
- **Nothing gets recorded.** Check Microphone permission for Voxa, then look at `~/.voxa/helper.log`.
- **Fn opens the emoji picker.** Set System Settings › Keyboard › "Press 🌐 key to" → **Do Nothing**.

## Privacy

Voxa runs on your Mac. Audio is sent to Groq only to be transcribed, using your own key.

## Build it yourself

You need the Xcode Command Line Tools (`xcode-select --install`).

```
npm install
npm run start:mac      # run in development
npm run dist:mac       # build dist/Voxa-Mac-arm64.dmg and Voxa-Mac-x64.dmg
npm run helper:mac     # build the helper on its own
mac/bin/voxa-helper --selftest   # helper tests
```

For Windows, run `npm run dist` on a Windows machine. See the [original repo](https://github.com/bennettc1213/voxa).

## License

The original repository doesn't include a license yet, so all rights to Voxa belong to its creator. This fork is shared as a GitHub fork for the macOS port, and the Mac changes are offered back to the original project.
