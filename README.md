# LankaPrice — Mobile App

Expo (React Native + TypeScript) mobile client for LankaPrice: daily wholesale
market prices across Sri Lanka with 7-day GRU price forecasts.

Built for **Expo Go** — no custom native modules.

## Run it

```bash
npm install
npx expo start
```

Then scan the QR code with Expo Go (Android) or press `i`/`w` for the iOS
simulator / web.

## Environment

Copy `.env.example` to `.env` and fill in your Supabase project values:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=your-publishable-key
```

`EXPO_PUBLIC_*` variables are inlined by Metro at build time. The key is a
publishable (anon) key — safe for a public read-only app.

## Structure

```
App.tsx                    — fonts (Poppins), SafeAreaProvider, navigation
src/
  theme/tokens.ts          — ANON design tokens (colors, type, spacing, radii)
  theme/theme.ts           — theme object + platform shadows
  types/db.ts              — DB row types + Supabase Database generic
  utils/supabase.ts        — Supabase client (AsyncStorage session)
  utils/format.ts          — price/date formatting + stats helpers
  hooks/usePriceRealtime.ts— realtime INSERT subscription on `price`
  components/              — Screen shell, SectionHeader, PriceCard,
                             EmptyState, StatBox, chart wrappers
  navigation/              — bottom tabs + detail stack
  screens/                 — Home, Prices, Forecast, Detail
```

## Screens

- **Home** — today's price summary cards for key commodities (Tomato, Beans,
  Carrot, Capsicum) and a featured 30-day history area chart with commodity
  chips.
- **Prices** — every commodity grouped by category for a selected market, with
  pull-to-refresh.
- **Forecast** — dashed 7-day prediction chart + low/avg/high stats per modeled
  commodity (reads the `prediction` table).
- **Detail** — 30-day history line with a dashed 7-day prediction overlay,
  low/avg/high stats, and a market selector.

Charts use `react-native-gifted-charts` `LineChart` (areaChart mode for the
history area; `data2` + `strokeDashArray2` for the dashed forecast overlay —
the installed gifted-charts version exposes area rendering through LineChart
props).

## Realtime

The app subscribes to `postgres_changes` INSERT events on the `price` table
via `supabase.channel('price-updates')` and live-appends new points to charts.
The `price` table must be added to the `supabase_realtime` publication and the
anon role needs a SELECT policy for realtime events to be delivered.

## DB schema

Shared contract (snake_case Postgres columns):

- `commodity(id, name, category, unit)`
- `market(id, name)`
- `price(id, date, commodity_id, market_id, price_low, price_high, price_avg, source_pdf)`
- `prediction(id, commodity_id, market_id, model_date, horizon_day, price_low, price_high, price_avg, created_at)`

## Validation

```bash
npx tsc --noEmit
npx expo export --platform web   # smoke test
```
