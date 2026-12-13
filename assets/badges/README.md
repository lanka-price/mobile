# Lanka Price market badges

Original editable SVG artwork. Each badge has a 48 × 48 viewBox and a softly colored category tile. Shape and labels carry meaning even without color.

## Mobile usage
- Price rows: render the badge at 36–40 dp, with the localized product name visible directly beside it. Make the whole row tappable.
- Filters: use a 24–28 dp badge beside a visible label in a control with a 48 dp minimum tap target.
- Bind your real stable commodity IDs to the slugs in manifest.json. The manifest labels are English references, not a replacement for your existing localization.
- Use the appropriate category icon for unmapped items; use other-products if the category is unknown. Do not infer an exact fish or crop from an ambiguous label.
- Expo: import via an existing SVG transformer if configured, or use react-native-svg with bundled XML and SvgXml. No remote fetch required.
- When the row already announces its product label, keep the SVG decorative to avoid duplicate screen-reader announcements.
- No text, embedded images, fonts, scripts, filters, or external references are used in the artwork.
