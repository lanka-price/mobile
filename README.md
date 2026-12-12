# Lanka Price — mobile

Expo React Native app for Sri Lankan farmers. It shows official recorded wholesale prices, the recent price history, the same period last year, saved agriculture notices, and a free-text assistant.

There is no login. The app does not guess a future price.

## Run

```bash
npm install
npx expo start
```

Android: `npm run android`. Web is only a layout check: `npm run web`.

Copy `.env.example` to `.env`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=your-publishable-key
EXPO_PUBLIC_INTELLIGENCE_API_URL=http://your-agent-host
```

`EXPO_PUBLIC_*` values are inlined at build time. The Supabase key is the publishable key.

## Product

Portrait, light mode. Package `com.lankalk.price`. Fonts are Poppins. Languages are English, Sinhala, and Tamil, saved on the device.

Tabs: Home, Prices, Season, News. Stack screens: Detail, Ask.

The selected market is shared and saved. If nothing is saved, the default is Dambulla.

Prices are the latest day that market actually published. Missing days stay blank. A report older than two days shows a waiting banner. A higher wholesale price is green, because the farmer is selling.

Home shows a short farmer crop list when those crops were traded: Tomato, Beans, Carrot, Cabbage, Potato, Big Onion, Brinjal, Green Chilli, Capsicum, Pumpkin. Prices lists every commodity for that day, with search and sort, in a virtualized list.

Season compares the last 30 recorded days with the same days last year. It is not a forecast.

News reads published notices from the database. Home and News show saved content from AsyncStorage while fetching a fresh copy. A network failure preserves the last saved content.

Ask sends the farmer's text unchanged, plus the app language, the session, a run id, and the open crop and market when a card is open. The backend decides whether that card is the subject. Progress on screen is four stages at most, taken from the live event stream. The answer is shown before evidence. Evidence cards stay collapsed.

```json
{
  "message": "Man welimada me kale hadanda hoda monada",
  "language": "en",
  "sessionId": "sess_…",
  "runId": "run_…",
  "context": { "commodityId": 12, "marketId": 8 }
}
```

## Design tokens

`src/theme/tokens.ts`

| Token | Value |
| --- | --- |
| white (page) | `#FFF8EE` |
| cultured | `#F3E6D0` |
| border | `#E2D3BC` |
| eerieBlack | `#1C140C` |
| onyx | `#3D3428` |
| sonicSilver | `#5C5346` |
| leafGreen / primary | `#1F7A4D` |
| negative | `#B42318` |
| warning | `#C47B17` |

`salmonPink` is the same green, kept so older styles still compile.

Prices use `formatQuotedPrice`: `Rs. 575/kg`. Dates use `formatFullDate` for the active language.

## Checks

```bash
npx tsc --noEmit
npm test
```

`src/legacy/ui` holds chart components that are not mounted. `src/forecast` and `src/utils/forecastSource.ts` are unused by the screens and are not a farmer-facing forecast.
