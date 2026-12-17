import React, { useId, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { displayUnit, formatFullDate, formatQuotedPrice } from '../../utils/format';
import { useI18n } from '../../i18n/I18nContext';
import type { Forecast } from '../../forecast/types';
import { axisDates, dayNumber, definedRuns, priceScale, type ChartPoint } from './chartGeometry';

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
};

const SERIES_COLORS = [
  theme.colors.forest, theme.colors.badgeGreen, theme.colors.sandyBrown, theme.colors.bittersweet,
  '#3D5A80', '#8B5E3C', '#2A9D8F', '#6D597A',
];
const FORECAST_COLOR = '#9B570D';
const AXIS_LEFT = 48;
const AXIS_RIGHT = 19;
const isPrice = (value: number | null | undefined): value is number => value != null && Number.isFinite(value);
const validDate = (date?: string | null): date is string => Boolean(date && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(dayNumber(date)));

export default function PriceAreaChart({
  items, series, forecasts = [], height = 200, color = theme.colors.forest, compact = false, unit, showCoverage = false, yearView = false,
}: Props) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<string>();
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { t, language } = useI18n();

  const lines = series?.length ? series : [{ id: 'recorded', label: t('recordedPricesOnly'), color, items: items ?? [] }];
  const recorded = lines.flatMap((line) => line.items).filter((point) => validDate(point.date) && isPrice(point.value));
  if (recorded.length === 0) return null;

  const next = forecasts.filter((point) => validDate(point.targetDate) && isPrice(point.predictedPrice));
  const dates = [...new Set([...recorded.map((point) => point.date!), ...next.map((point) => point.targetDate!)])].sort();
  const latest = recorded.reduce((best, point) => point.date! >= best.date! ? point : best);
  const earliest = dates[0];
  const includeYear = yearView || earliest.slice(0, 4) !== dates.at(-1)!.slice(0, 4);
  const dateLabelWidth = includeYear ? 72 : 52;
  const selection = selected && dates.includes(selected) ? selected : latest.date!;
  const focus = dates.indexOf(selection);
  const focusForecast = next.find((point) => point.targetDate === selection);
  const shown = focusForecast
    ? [{ id: 'forecast', label: t('chartPublishedForecast'), color: FORECAST_COLOR, value: focusForecast.predictedPrice }]
    : lines.flatMap((line) => {
      const value = line.items.find((point) => point.date === selection)?.value;
      return isPrice(value) ? [{ id: line.id, label: line.label, color: line.color, value }] : [];
    });

  const values = [
    ...recorded.map((point) => point.value!),
    ...next.flatMap((point) => [point.predictedLow, point.predictedPrice, point.predictedHigh].filter(isPrice)),
  ];
  const { low, high, ticks } = priceScale(values);
  const top = 12;
  const bottom = height - 10;
  const plotWidth = Math.max(1, width - AXIS_LEFT - AXIS_RIGHT);
  const first = dayNumber(dates[0]);
  const last = dayNumber(dates.at(-1)!);
  const x = (date: string) => AXIS_LEFT + (first === last ? plotWidth / 2 : (dayNumber(date) - first) * plotWidth / (last - first));
  const y = (value: number) => bottom - (value - low) * (bottom - top) / (high - low);
  const plotLine = (points: { date: string; value: number }[]) => points.map(({ date, value }, i) => `${i ? 'L' : 'M'} ${x(date)} ${y(value)}`).join(' ');
  const dateTicks = axisDates(dates, plotWidth);
  const firstForecast = next[0]?.targetDate;
  const forecastStart = firstForecast ? (x(firstForecast) + x(latest.date!)) / 2 : undefined;
  const formatTick = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 1 });
  const runBounds = definedRuns(next, (point) => isPrice(point.predictedLow) && isPrice(point.predictedHigh));

  return (
    <View style={styles.wrap} onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}>
      {showCoverage ? (
        <Text style={styles.caption}>{t('chartRecordedRange')} · {earliest} – {latest.date}</Text>
      ) : !compact ? <Text style={styles.caption}>{t('chartHistoryCaption')}</Text> : null}
      {lines.length > 1 || next.length > 0 ? (
        <View style={styles.legend}>
          {lines.map((line) => (
            <View key={line.id} style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: line.color }]} />
              <Text style={styles.axis}>{line.label}</Text>
            </View>
          ))}
          {next.length ? (
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, styles.forecastSwatch]} />
              <Text style={styles.axis}>{t('chartPublishedForecast')}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={styles.readout}>
        <View style={styles.readoutCopy} accessibilityLiveRegion="polite">
          <Text style={styles.readoutDate}>{formatFullDate(selection, language)}</Text>
          {shown.map((entry) => (
            <Text key={entry.id} style={[styles.readoutValue, { color: entry.color }]}>
              {lines.length > 1 || focusForecast ? `${entry.label} · ` : ''}{formatQuotedPrice(entry.value, unit)}
            </Text>
          ))}
          {isPrice(focusForecast?.predictedLow) && isPrice(focusForecast?.predictedHigh) ? (
            <Text style={styles.axis}>{t('chartForecastRange')} · {formatQuotedPrice(focusForecast.predictedLow, unit)} – {formatQuotedPrice(focusForecast.predictedHigh, unit)}</Text>
          ) : null}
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
      <Text style={styles.unit}>Rs/{displayUnit(unit)}</Text>
      {width > AXIS_LEFT + AXIS_RIGHT ? (
        <>
          <View style={{ height }}>
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <Stop offset="0" stopColor={color} stopOpacity={0.17} />
                  <Stop offset="1" stopColor={color} stopOpacity={0.025} />
                </LinearGradient>
              </Defs>
              {forecastStart != null ? <Rect x={forecastStart} y={top} width={Math.max(0, width - AXIS_RIGHT - forecastStart)} height={bottom - top} fill={FORECAST_COLOR} opacity={0.06} /> : null}
              {ticks.map((tick) => <Line key={tick} x1={AXIS_LEFT} x2={width - AXIS_RIGHT} y1={y(tick)} y2={y(tick)} stroke={theme.colors.border} strokeWidth={1} />)}
              {lines.flatMap((line) => definedRuns(line.items, (point) => validDate(point.date) && isPrice(point.value)).map((run, index) => {
                const points = run.map((point) => ({ date: point.date!, value: point.value! }));
                const path = plotLine(points);
                const start = points[0];
                const end = points.at(-1)!;
                return (
                  <React.Fragment key={`${line.id}:${index}`}>
                    {lines.length === 1 && points.length > 1 ? <Path d={`${path} L ${x(end.date)} ${bottom} L ${x(start.date)} ${bottom} Z`} fill={`url(#${gradientId})`} /> : null}
                    <Path d={path} stroke={line.color} strokeWidth={2.7} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={line.dashed ? [7, 5] : undefined} fill="none" />
                    {points.length <= 26 ? points.map((point) => <Circle key={point.date} cx={x(point.date)} cy={y(point.value)} r={3} fill={theme.colors.paper} stroke={line.color} strokeWidth={1.8} />) : null}
                  </React.Fragment>
                );
              }))}
              {runBounds.map((run) => {
                const upper = run.map((point) => ({ date: point.targetDate!, value: point.predictedHigh! }));
                const lower = [...run].reverse().map((point) => ({ date: point.targetDate!, value: point.predictedLow! }));
                if (run.length === 1) return <Line key={upper[0].date} x1={x(upper[0].date)} x2={x(upper[0].date)} y1={y(upper[0].value)} y2={y(lower[0].value)} stroke={FORECAST_COLOR} strokeWidth={6} strokeLinecap="round" opacity={0.25} />;
                return <Path key={upper[0].date} d={`${plotLine(upper)} ${plotLine(lower).replace(/^M/, 'L')} Z`} fill={FORECAST_COLOR} opacity={0.17} />;
              })}
              {next.length ? (
                <>
                  <Path d={plotLine(next.map((point) => ({ date: point.targetDate!, value: point.predictedPrice! })))} stroke={FORECAST_COLOR} strokeWidth={2.5} strokeDasharray={[6, 5]} strokeLinecap="round" fill="none" />
                  {next.map((point) => <Circle key={point.targetDate!} cx={x(point.targetDate!)} cy={y(point.predictedPrice!)} r={3.5} fill={FORECAST_COLOR} />)}
                </>
              ) : null}
              <Line x1={x(selection)} x2={x(selection)} y1={top} y2={bottom} stroke={theme.colors.sonicSilver} strokeWidth={1} strokeDasharray={[3, 4]} opacity={0.65} />
              {shown.map((entry) => <Circle key={entry.id} cx={x(selection)} cy={y(entry.value!)} r={5} fill={entry.color} stroke={theme.colors.paper} strokeWidth={2} />)}
              {dates.map((date, index) => {
                const left = index === 0 ? AXIS_LEFT : (x(dates[index - 1]) + x(date)) / 2;
                const right = index === dates.length - 1 ? width - AXIS_RIGHT : (x(date) + x(dates[index + 1])) / 2;
                return <Rect key={date} x={left} y={0} width={Math.max(1, right - left)} height={height} fill="transparent" onPress={() => setSelected(date)} />;
              })}
            </Svg>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {ticks.map((tick) => (
                <Text key={tick} style={[styles.axis, styles.yTick, { top: y(tick) - 9 }]}>{formatTick.format(tick)}</Text>
              ))}
            </View>
          </View>
          <View style={styles.dateAxis} accessibilityLabel={dateTicks.map((date) => formatFullDate(date, language)).join(' · ')}>
            {dateTicks.map((date) => (
              <Text key={date} style={[styles.axis, styles.dateTick, { width: dateLabelWidth, left: Math.max(0, Math.min(width - dateLabelWidth, x(date) - dateLabelWidth / 2)) }]}>
                {date.slice(8, 10)}/{date.slice(5, 7)}{includeYear ? `/${date.slice(2, 4)}` : ''}
              </Text>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

export { SERIES_COLORS };

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  caption: { fontFamily: theme.fontFamily.medium, fontSize: theme.fontSize.xs, color: theme.colors.onyx, marginBottom: 5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  legendItem: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  legendSwatch: { height: 3, width: 17, borderRadius: 2 },
  forecastSwatch: { height: 0, borderBottomWidth: 2, borderColor: FORECAST_COLOR, borderStyle: 'dashed' },
  axis: { fontFamily: theme.fontFamily.medium, fontSize: 13, color: theme.colors.onyx, lineHeight: 17 },
  yTick: { position: 'absolute', width: AXIS_LEFT - 8, textAlign: 'right' },
  dateAxis: { height: 24, position: 'relative' },
  dateTick: { position: 'absolute', textAlign: 'center' },
  unit: { fontFamily: theme.fontFamily.medium, fontSize: 12, color: theme.colors.sonicSilver, marginTop: 6 },
  readout: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, backgroundColor: theme.colors.white, paddingHorizontal: theme.spacing.sm, paddingVertical: 4, borderRadius: theme.radii.sm },
  readoutCopy: { flex: 1 },
  readoutDate: { fontFamily: theme.fontFamily.medium, color: theme.colors.onyx, fontSize: 12, lineHeight: 19 },
  readoutValue: { fontFamily: theme.fontFamily.semibold, fontSize: theme.fontSize.xs, lineHeight: 21 },
  navigation: { flexDirection: 'row', gap: 4 },
  arrow: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.sm, backgroundColor: theme.colors.cultured },
  arrowDisabled: { opacity: 0.35 },
});
