# Oil Change Reminder

**Platform: Android phones only.**

An open-source mobile app for tracking motorcycle mileage, oil changes, and
fuel costs. Log how far you ride, see when your next oil change is due, and track
fuel consumption from one full tank to the next. Your data is stored on your
device, so the app works offline.

The app is working and ready to try. It's an early version, and the features
and interface may change as the project develops.

## Install on Android

Open the [v1.0.0 pre-release](https://github.com/abdessamii409/oil-change-reminder/releases/tag/v1.0.0)
and download `oil-change-reminder-arm64-v1.0.0.apk` from **Assets**. The APK
requires an ARM64 Android phone running Android 7.0 or later. Open the APK on
your phone and allow installation from that source if Android prompts you.

## Feedback and feature ideas

Have you found a bug or thought of something you'd like added to the app?
Feel free to [open a GitHub issue](https://github.com/abdessamii409/oil-change-reminder/issues/new).
For a bug, share your Android version and the steps to reproduce it. For a feature
idea, tell us what you'd like to do and how it would help you. Ideas are welcome
even if you don't plan to write any code.

## Features

- One locally stored motorcycle profile
- Mileage-based oil-change status (no time-based oil interval)
- Daily ride logging that increments the odometer
- Oil-change records that start a new mileage interval
- Fuel entries based on amount paid and price per litre (MAD)
- Automatic litre calculation
- Partial and full-tank refuelling
- Exact, adjusted, estimated, or excluded consumption periods
- Weekly/monthly distance, fuel costs, weighted consumption, and history
- Optional local daily reminder to log mileage

## Fuel calculation

The first full tank creates a baseline. At the next full tank:

`consumption (L/100 km) = fuel consumed ÷ distance × 100`

All partial refills after the baseline are included. If something unusual
happened, the rider can add unrecorded litres, subtract lost/removed litres,
keep an estimated result, or exclude that period. Exclusion affects only
consumption statistics; the expense remains in cost totals.

## Run locally

Install Node.js 24, then run the following from the project folder to install
dependencies and start Expo.

```sh
npm ci
npm start
```

Open the project in a compatible version of Expo Go. To build and run the native
Android app, set up the Android SDK and a JDK (Java 21 was used for the local
build), then run `npm run android`. The native build supports Android
notifications, which are disabled in Expo Go for this project.

## Checks

```sh
npm run typecheck
npm test
```

## License

[MIT](LICENSE)
