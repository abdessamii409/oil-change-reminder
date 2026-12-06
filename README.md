# Motorcycle mileage, oil, and fuel tracker

An offline-first Expo app for one motorcycle. It turns daily distance entries
into an odometer and oil-change reminder, and turns fuel spending into volume,
cost, and full-tank consumption statistics.

## Included in the MVP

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

## Run and verify

```sh
npm run android
npm run typecheck
npm test
```

The main app works in Expo Go. Android notification scheduling requires a
development or release build; the settings screen reports this clearly in Expo
Go. The `expo-notifications` config plugin is already included for installable
builds.

All application data is kept in the on-device SQLite database. There is no
account, cloud sync, GPS tracking, or external vehicle database in this MVP.
