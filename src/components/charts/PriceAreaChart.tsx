import React, { useId, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { displayUnit, formatFullDate, formatQuotedPrice } from '../../utils/format';
import { useI18n } from '../../i18n/I18nContext';
import type { Forecast } from '../../forecast/types';
import PriceChange from '../PriceChange';
import { axisDates, dayNumber, definedRuns, priceOn, priceScale, recordedRuns, spreadLabels, type ChartPoint } from './chartGeometry';

export type { ChartPoint } from './chartGeometry';
export type ChartSeries = {
  id: string;
  label: string;
  color: string;
  items: ChartPoint[];
  unit?: string | null;
  dashed?: boolean;
};

type Props = {
  items?: ChartPoint[];
  series?: ChartSeries[];
  forecasts?: Forecast[];
  height?: number;
  color?: string;
  compact?: boolean;
  unit?: string | null;
  showCoverage?: boolean;
  yearView?: boolean;
  /** Full screen: no cards or buttons; the prices are written on the chart itself. */
  full?: boolean;
  /** The page drew itself sideways because the screen did not turn. */
  turned?: boolean;
};

/** Four lines at most; far apart in lightness as well as hue so they stay apart in sunlight. */
const SERIES_COLORS = [theme.colors.forest, '#D9822B', '#2F6DB5', '#8E3B5E'];
const FORECAST_COLOR = '#9B570D';
const WEEK_SHARE = 0.36; // a week beside a year of prices would be too thin to read, so it gets its own part of the chart
const MAX_TEXT = 1.3; // axis text follows the phone's text size up to here; the space for it grows with it
const DIGIT = 8.4;
export const dateAxisHeight = (fontScale: number) => 24 * Math.min(fontScale, MAX_TEXT);
const isPrice = (value: number | null | undefined): value is number => value != null && Number.isFinite(value);
const validDate = (date?: string | null): date is string => Boolean(date && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(dayNumber(date)));

export default function PriceAreaChart({
  items, series, forecasts = [], height = 200, color = theme.colors.forest, compact = false, unit, showCoverage = false, yearView = false, full = false, turned = false,
}: Props) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<string>();
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { t, language } = useI18n();
  const textScale = Math.min(useWindowDimensions().fontScale, MAX_TEXT);

  const lines = series?.length ? series : [{ id: 'recorded', label: t('recordedPricesOnly'), color, items: items ?? [] }];
  const recorded = lines.flatMap((line) => line.items).filter((point) => validDate(point.date) && isPrice(point.value));
  if (recorded.length === 0) return null;

  const latest = recorded.reduce((best, point) => point.date! >= best.date! ? point : best);
  const week = forecasts.find((point) => validDate(point.targetDate) && point.targetDate > latest.date! && [point.predictedLow, point.predictedPrice, point.predictedHigh].every(isPrice));
  const levels = week ? [
    { id: 'forecastHighest', label: t('forecastHighest'), color: theme.colors.positive, value: week.predictedHigh! },
    { id: 'forecastAverage', label: t('forecastAverage'), color: FORECAST_COLOR, value: week.predictedPrice! },
    { id: 'forecastLowest', label: t('forecastLowest'), color: theme.colors.negative, value: week.predictedLow! },
  ] : [];
  const dates = [...new Set(recorded.map((point) => point.date!))].sort();
  const earliest = dates[0];
  const selection = selected && dates.includes(selected) ? selected : latest.date!;
  const focus = dates.indexOf(selection);
  const comparing = lines.length > 1;
  const shown = lines.flatMap((line) => {
    const point = comparing ? priceOn(line.items, selection) : line.items.find((item) => item.date === selection);
    return isPrice(point?.value) ? [{ id: line.id, label: line.label, color: line.color, value: point.value, date: point.date! }] : [];
  });

  const { low, high, ticks: allTicks } = priceScale([...recorded.map((point) => point.value!), ...levels.map((level) => level.value)]);
  const ticks = allTicks.length > 6 ? allTicks.filter((_, index) => index % 2 === 0) : allTicks;
  const number = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 1 });
  const whole = (value: number) => number.format(Math.round(value));
  // The side columns are as wide as the longest number in them, so no digit is cut.
  const room = (labels: string[]) => Math.max(...labels.map((label) => label.length)) * DIGIT * textScale;
  const axisLeft = Math.ceil(room(ticks.map((tick) => number.format(tick)))) + 10;
  const percent = (value: number) => {
    const change = Math.round(100 * (value / latest.value! - 1));
    return `${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change)}%`;
  };
  const pillWidth = week ? Math.max(full ? 104 * textScale : 0, Math.ceil(room(levels.map((level) => full ? `${whole(level.value)}  ${percent(level.value)}` : whole(level.value)))) + 16) : 0;
  const axisRight = week ? pillWidth + 10 : 16;
  const top = full ? 34 * textScale : 14;
  const bottom = height - 12;
  const plotWidth = Math.max(1, width - axisLeft - axisRight);
  const weekWidth = week ? plotWidth * (full ? 0.3 : WEEK_SHARE) : 0;
  const pastWidth = plotWidth - weekWidth;
  const weekStart = axisLeft + pastWidth;
  const weekEnd = weekStart + weekWidth;
  const first = dayNumber(earliest);
  const last = dayNumber(latest.date!);
  const x = (date: string) => axisLeft + (first === last ? (week ? pastWidth : plotWidth / 2) : (dayNumber(date) - first) * pastWidth / (last - first));
  const y = (value: number) => bottom - (value - low) * (bottom - top) / (high - low);
  const plotLine = (points: { date: string; value: number }[]) => points.map(({ date, value }, i) => `${i ? 'L' : 'M'} ${x(date)} ${y(value)}`).join(' ');
  const pillHeight = (full ? 40 : 22) * textScale;
  const pillMiddle = spreadLabels(levels.map((level) => y(level.value)), pillHeight + 3, top - 14 + pillHeight / 2, height - pillHeight / 2);

  const includeYear = yearView || earliest.slice(0, 4) !== latest.date!.slice(0, 4);
  const dateWidth = (includeYear ? 74 : 60) * textScale;
  const dateLeft = (at: number) => Math.max(0, Math.min(width - dateWidth, at - dateWidth / 2));
  const dateText = new Intl.DateTimeFormat(language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-GB',
    { day: 'numeric', month: 'short', ...(includeYear ? { year: '2-digit' } : {}), timeZone: 'UTC' });
  // The latest date always keeps its label; earlier ones give way when there is no room.
  const dateTicks = [...axisDates(dates, pastWidth).filter((date) => date !== latest.date), latest.date!].reverse()
    .reduce<{ date: string; left: number }[]>((kept, date) => {
      const left = dateLeft(x(date));
      const limit = kept.length ? kept[kept.length - 1].left : week ? dateLeft(weekEnd) : Infinity;
      return left + dateWidth <= limit || (!kept.length && !week) ? [...kept, { date, left }] : kept;
    }, []);
  if (week) dateTicks.push({ date: week.targetDate!, left: dateLeft(weekEnd) });

  const pick = (event: GestureResponderEvent) => {
    // Browsers measure a touch on the unturned box.
    const at = turned && Platform.OS === 'web' ? event.nativeEvent.locationY : event.nativeEvent.locationX;
    setSelected(dates.reduce((best, date) => Math.abs(x(date) - at) < Math.abs(x(best) - at) ? date : best));
  };

  const wide = width > 520;
  const tip = `${formatFullDate(selection, language)}  ·  ${shown.map((entry) => formatQuotedPrice(entry.value, unit)).join('  ')}`;
  const readout = (
    <View style={styles.readout}>
      <View style={styles.readoutCopy} accessibilityLiveRegion="polite">
        <Text style={styles.readoutDate}>{formatFullDate(selection, language)}</Text>
        {comparing ? null : shown.map((entry) => (
          <Text key={entry.id} style={[styles.readoutValue, { color: entry.color }]}>{formatQuotedPrice(entry.value, unit)}</Text>
        ))}
      </View>
      <View style={styles.navigation}>
        {([-1, 1] as const).map((step) => (
          <Pressable
            key={step}
            accessibilityRole="button"
            accessibilityLabel={t(step < 0 ? 'chartPreviousDate' : 'chartNextDate')}
            disabled={!dates[focus + step]}
            onPress={() => setSelected(dates[focus + step])}
            style={[styles.arrow, !dates[focus + step] && styles.arrowDisabled]}
          >
            <Ionicons name={step < 0 ? 'chevron-back' : 'chevron-forward'} size={17} color={theme.colors.forest} />
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.wrap} onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}>
      {week && !full ? (
        <>
          <Text style={styles.weekTitle}>{t('forecastUntil').replace('{date}', formatFullDate(week.targetDate!, language))} · Rs/{displayUnit(unit)}</Text>
          <View style={styles.levels}>
            {wide ? readout : null}
            {levels.map((level) => {
              return (
                <View key={level.id} accessible style={[styles.level, wide && styles.levelWide, { borderLeftColor: level.color }]}>
                  <Text maxFontSizeMultiplier={MAX_TEXT} style={[styles.levelLabel, wide && styles.levelLabelWide]}>{level.label}</Text>
                  <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.levelPrice}>{whole(level.value)}</Text>
                  <Text maxFontSizeMultiplier={MAX_TEXT} style={[styles.levelChange, { color: level.color }]}>{percent(level.value)}</Text>
                </View>
              );
            })}
          </View>
        </>
      ) : null}
      {full || (wide && week) ? null : readout}
      {comparing && !full ? lines.map((line) => {
        const now = shown.find((entry) => entry.id === line.id);
        const start = line.items.find((point) => isPrice(point.value));
        return (
          <View key={line.id} style={styles.compareRow}>
            <View style={[styles.compareSwatch, { backgroundColor: line.color }]} />
            <View style={styles.compareCopy}>
              <Text style={styles.compareName}>{line.label}</Text>
              {now && now.date !== selection ? <Text style={styles.compareDate}>{formatFullDate(now.date, language)}</Text> : null}
            </View>
            <View style={styles.compareValue}>
              <Text style={styles.comparePrice}>{now ? formatQuotedPrice(now.value, unit) : '–'}</Text>
              {now && start ? <PriceChange value={now.value - start.value!} /> : null}
            </View>
          </View>
        );
      }) : null}
      {comparing && !full ? <Text style={styles.compareNote}>{t('compareChangeNote').replace('{date}', formatFullDate(earliest, language))}</Text> : null}
      {week || full ? null : <Text style={styles.unit}>Rs/{displayUnit(unit)}</Text>}
      {width > axisLeft + axisRight ? (
        <>
          <View style={{ height }}>
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <Stop offset="0" stopColor={color} stopOpacity={0.17} />
                  <Stop offset="1" stopColor={color} stopOpacity={0.025} />
                </LinearGradient>
              </Defs>
              {ticks.map((tick) => <Line key={tick} x1={axisLeft} x2={width - axisRight} y1={y(tick)} y2={y(tick)} stroke={theme.colors.border} strokeWidth={1} strokeDasharray={[4, 5]} />)}
              {lines.flatMap((line) => (comparing ? recordedRuns(line.items) : definedRuns(line.items, (point) => validDate(point.date) && isPrice(point.value))).map((run, index) => {
                const points = run.map((point) => ({ date: point.date!, value: point.value! }));
                const path = plotLine(points);
                const start = points[0];
                const end = points.at(-1)!;
                return (
                  <React.Fragment key={`${line.id}:${index}`}>
                    {lines.length === 1 && points.length > 1 ? <Path d={`${path} L ${x(end.date)} ${bottom} L ${x(start.date)} ${bottom} Z`} fill={`url(#${gradientId})`} /> : null}
                    <Path d={path} stroke={line.color} strokeWidth={2.7} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={line.dashed ? [7, 5] : undefined} fill="none" />
                    {points.length === 1 ? <Circle cx={x(start.date)} cy={y(start.value)} r={3} fill={line.color} /> : null}
                  </React.Fragment>
                );
              }))}
              {week ? (
                <>
                  <Path d={`M ${weekStart} ${y(latest.value!)} L ${weekEnd} ${y(week.predictedHigh!)} L ${weekEnd} ${y(week.predictedLow!)} Z`} fill={FORECAST_COLOR} opacity={0.08} />
                  {levels.map((level) => (
                    <React.Fragment key={level.id}>
                      <Line x1={weekStart} y1={y(latest.value!)} x2={weekEnd} y2={y(level.value)} stroke={level.color} strokeWidth={2.4} strokeDasharray={[8, 6]} strokeLinecap="round" />
                      <Circle cx={weekEnd} cy={y(level.value)} r={9} fill={level.color} opacity={0.18} />
                      <Circle cx={weekEnd} cy={y(level.value)} r={5} fill={level.color} />
                    </React.Fragment>
                  ))}
                </>
              ) : null}
              <Line x1={x(selection)} x2={x(selection)} y1={top} y2={bottom} stroke={theme.colors.sonicSilver} strokeWidth={1} strokeDasharray={[3, 4]} opacity={0.65} />
              {shown.map((entry) => <Circle key={entry.id} cx={x(entry.date)} cy={y(entry.value!)} r={5} fill={entry.color} stroke={theme.colors.paper} strokeWidth={2} />)}
            </Svg>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {ticks.map((tick) => (
                <Text key={tick} maxFontSizeMultiplier={MAX_TEXT} numberOfLines={1} style={[styles.axis, styles.yTick, { width: axisLeft - 6, top: y(tick) - 9 * textScale }]}>{number.format(tick)}</Text>
              ))}
              {full ? (
                <View style={[styles.strip, { width: week ? weekStart : width }]}>
                  <Text maxFontSizeMultiplier={MAX_TEXT} numberOfLines={1} style={styles.tip} accessibilityLiveRegion="polite">{tip}</Text>
                </View>
              ) : null}
              {full && week ? (
                <View style={[styles.strip, { left: weekStart, right: 0, alignItems: 'center' }]}>
                  <Text maxFontSizeMultiplier={MAX_TEXT} numberOfLines={1} style={styles.zone}>{t('forecastZone')}</Text>
                </View>
              ) : null}
              {levels.map((level, i) => (
                <View key={level.id} style={[styles.pill, { width: pillWidth, height: pillHeight, top: pillMiddle[i] - pillHeight / 2, backgroundColor: level.color }]}>
                  {full ? <Text maxFontSizeMultiplier={MAX_TEXT} numberOfLines={1} style={styles.pillLabel}>{level.label}</Text> : null}
                  <Text maxFontSizeMultiplier={MAX_TEXT} numberOfLines={1} style={styles.pillText}>{whole(level.value)}{full ? `  ${percent(level.value)}` : ''}</Text>
                </View>
              ))}
            </View>
            <View
              style={StyleSheet.absoluteFill}
              onStartShouldSetResponder={() => true}
              onResponderGrant={pick}
              onResponderMove={pick}
            />
          </View>
          <View style={{ height: dateAxisHeight(textScale) }} accessible accessibilityLabel={dateTicks.map(({ date }) => formatFullDate(date, language)).join(' · ')}>
            {dateTicks.map(({ date, left }) => (
              <Text key={date} maxFontSizeMultiplier={MAX_TEXT} numberOfLines={1} style={[styles.axis, styles.dateTick, { width: dateWidth, left }]}>
                {dateText.format(new Date(`${date}T00:00:00Z`))}
              </Text>
            ))}
          </View>
          {showCoverage && !week ? <Text style={styles.caption}>{t('chartRecordedRange')} · {formatFullDate(earliest, language)} – {formatFullDate(latest.date!, language)}</Text> : null}
        </>
      ) : null}
    </View>
  );
}

export { SERIES_COLORS };

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  caption: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, color: theme.colors.onyx, marginBottom: 5 },
  compareRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, minHeight: 60, paddingVertical: theme.spacing.sm, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  compareSwatch: { width: 8, alignSelf: 'stretch', borderRadius: 4 },
  compareCopy: { flex: 1 },
  compareName: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, lineHeight: 26, color: theme.colors.eerieBlack },
  compareDate: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.sonicSilver },
  compareValue: { alignItems: 'flex-end' },
  comparePrice: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 27, color: theme.colors.eerieBlack },
  compareNote: { fontFamily: theme.fontFamily.regular, fontSize: theme.fontSize.xs, lineHeight: 22, color: theme.colors.sonicSilver, marginVertical: theme.spacing.sm },
  axis: { fontFamily: theme.fontFamily.medium, fontSize: 13, color: theme.colors.onyx, lineHeight: 17 },
  yTick: { position: 'absolute', textAlign: 'right' },
  pill: { position: 'absolute', right: 0, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: theme.fontFamily.semibold, fontSize: 13, lineHeight: 18, color: theme.colors.paper },
  pillLabel: { fontFamily: theme.fontFamily.medium, fontSize: 11, lineHeight: 16, color: theme.colors.paper },
  strip: { position: 'absolute', top: 0, left: 0, alignItems: 'flex-start' },
  tip: { fontFamily: theme.fontFamily.semibold, fontSize: 13, lineHeight: 22, color: theme.colors.forest, backgroundColor: theme.colors.cultured, borderRadius: 7, paddingHorizontal: 10, overflow: 'hidden' },
  zone: { fontFamily: theme.fontFamily.medium, fontSize: 13, lineHeight: 22, color: FORECAST_COLOR },
  dateTick: { position: 'absolute', textAlign: 'center', lineHeight: 22 },
  weekTitle: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.sm, lineHeight: 24, color: theme.colors.onyx, marginBottom: 6 },
  levels: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  level: { flex: 1, borderLeftWidth: 4, borderRadius: theme.radii.sm, backgroundColor: theme.colors.white, paddingVertical: 6, paddingLeft: 8, paddingRight: 4 },
  levelWide: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: theme.spacing.md, paddingVertical: 2 },
  levelLabelWide: { width: '100%' },
  levelLabel: { fontFamily: theme.fontFamily.medium, fontSize: 13, lineHeight: 20, color: theme.colors.onyx },
  levelPrice: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.md, lineHeight: 27, color: theme.colors.eerieBlack },
  levelChange: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, lineHeight: 21 },
  unit: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: theme.colors.sonicSilver, marginTop: 6 },
  readout: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, backgroundColor: theme.colors.white, paddingHorizontal: theme.spacing.sm, paddingVertical: 4, borderRadius: theme.radii.sm },
  readoutCopy: { flex: 1 },
  readoutDate: { fontFamily: theme.fontFamily.medium, color: theme.colors.onyx, fontSize: 12, lineHeight: 19 },
  readoutValue: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, lineHeight: 21 },
  navigation: { flexDirection: 'row', gap: 4 },
  arrow: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.sm, backgroundColor: theme.colors.cultured },
  arrowDisabled: { opacity: 0.35 },
});
