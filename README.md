# Lanka Price — mobile

Expo React Native app for Sri Lankan farmers: wholesale boards, season compare, notices, and Ask (AI).

## Run

```bash
cp .env.example .env   # Supabase + EXPO_PUBLIC_INTELLIGENCE_API_URL
npm install
npx expo start
```

`EXPO_PUBLIC_INTELLIGENCE_API_URL` should point at the public agent (e.g. `http://140.245.241.28`). The agent listens on the VM behind nginx; port 3100 is not public.

No login. Recorded prices only on portrait charts; landscape may show estimate guides.
