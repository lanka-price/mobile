import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LineChart, lineDataItem } from 'react-native-gifted-charts';
import { theme } from '../../theme/theme';
import { displayUnit, formatDateLabel, formatPrice, formatQuotedPrice } from '../../utils/format';
import { useI18n } from '../../i18n/I18nContext';

export type ChartPoint = { value?: number; date?: string };

export type ChartSeries = {
  id: string;
  label: string;
  color: string;
  items: ChartPoint[];
  unit?: string | null;
  dashed?: boolean;
};

export type GuideLevels = {
  min: number;
  avg: number;
  max: number;
};

interface PriceAreaChartProps {
  items?: ChartPoint[];
  /** Recorded series for compare mode (any count via dataSet). */
  series?: ChartSeries[];
  /**
   * Three straight forecast rays from the last recorded point to min / avg / max.
   * Matches the landscape chart mockup — only drawn when levels exist.
   */
  guides?: GuideLevels | null;
  height?: number;
  color?: string;
  compact?: boolean;
  unit?: string | null;
}

const SERIES_COLORS = [
  theme.colors.forest,
  theme.colors.badgeGreen,
  theme.colors.sandyBrown,
  theme.colors.bittersweet,
  '#3D5A80',
  '#8B5E3C',
  '#2A9D8F',
  '#6D597A',
];

type GiftedPoint = lineDataItem & { date?: string };

function toGifted(items: ChartPoint[], labelEvery: number): GiftedPoint[] {
  return items.map((item, index) => {
    const point: GiftedPoint = {
      date: item.date,
      label: item.date && index % labelEvery === 0 ? item.date.slice(8, 10) + '/' + item.date.slice(5, 7) : '',
    };
    if (item.value != null && Number.isFinite(item.value)) point.value = item.value;
    return point;
  });
}

/** Pad so a dashed ray starts at the last history point and ends at `endValue`. */
function forecastRay(historyLen: number, lastValue: number, endValue: number): GiftedPoint[] {
  const pads: GiftedPoint[] = historyLen > 1 ? Array.from({ length: historyLen - 1 }, () => ({})) : [];
  return [
    ...pads,
    { value: lastValue, hideDataPoint: true },
    {
      value: endValue,
      dataPointColor: theme.colors.forest,
      dataPointRadius: 5,
    },
  ];
}

/**
 * Observed wholesale prices. Compare mode uses dataSet (any number of series).
 * Optional guide rays fan from the last recorded point to min / avg / max.
 */
export default function PriceAreaChart({
  items,
  series,
  guides = null,
  height = 220,
  color = theme.colors.forest,
  compact = false,
  unit,
}: PriceAreaChartProps) {
  const [width, setWidth] = useState(0);
  const { t } = useI18n();

  const compareMode = Boolean(series && series.length > 0);
  const activeSeries: ChartSeries[] = useMemo(() => {
    if (series && series.length > 0) return series;
    if (items && items.length > 0) {
      return [{ id: 'main', label: t('recordedPricesOnly', 'Recorded'), color, items }];
    }
    return [];
  }, [series, items, color, t]);

  const primary = activeSeries[0];
  const primaryValues = primary?.items.filter((item) => item.value != null && Number.isFinite(item.value)) ?? [];
  if (!primary || primaryValues.length === 0) return null;

  const labelEvery = Math.max(1, Math.ceil(primary.items.length / 4));
  const historyData = toGifted(primary.items, labelEvery);
  const lastValue = primaryValues[primaryValues.length - 1]?.value as number;
  const showDots = primaryValues.length <= 40 && !compareMode && !guides;
  const axisWidth = 44;
  const plotWidth = Math.max(120, width - axisWidth);
  const formatValue = (value: number) => unit ? formatQuotedPrice(value, unit) : formatPrice(value);

  const dataSet = compareMode
    ? activeSeries.map((entry) => ({
        data: toGifted(entry.items, labelEvery),
        color: entry.color,
        thickness: 2.5,
        strokeDashArray: entry.dashed ? [8, 5] : undefined,
        hideDataPoints: entry.items.filter((point) => point.value != null).length > 1,
        dataPointsColor: entry.color,
        dataPointsRadius: 4,
        curved: false,
      }))
    : undefined;

  const rayAvg = !compareMode && guides ? forecastRay(primary.items.length, lastValue, guides.avg) : undefined;
  const rayMin = !compareMode && guides ? forecastRay(primary.items.length, lastValue, guides.min) : undefined;
  const rayMax = !compareMode && guides ? forecastRay(primary.items.length, lastValue, guides.max) : undefined;

  return (
    <View
      style={styles.wrap}
      accessibilityRole="summary"
      accessibilityLabel={t('chartSummary')
        .replace('{count}', String(primaryValues.length))
        .replace('{latest}', formatPrice(lastValue))}
      onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}
    >
      {compact ? null : <Text style={styles.caption}>{t('chartHistoryCaption')}</Text>}
      {unit ? <Text style={styles.guidesCaption}>Rs/{displayUnit(unit)}</Text> : null}

      {compareMode ? (
        <View style={styles.legend}>
          {activeSeries.map((entry) => (
            <View key={entry.id} style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: entry.color }]} />
              <Text style={styles.legendText} numberOfLines={1}>
                {entry.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {guides && !compareMode ? (
        <Text style={styles.guidesCaption}>{t('estimateGuidesCaption')}</Text>
      ) : null}

      {width > 0 ? (
        compareMode && dataSet ? (
          <LineChart
            dataSet={dataSet as never}
            width={plotWidth}
            yAxisLabelWidth={axisWidth}
            height={height}
            adjustToWidth
            interpolateMissingValues={false}
            extrapolateMissingValues={false}
            rulesType="solid"
            rulesColor={theme.colors.border}
            yAxisColor={theme.colors.border}
            xAxisColor={theme.colors.border}
            yAxisTextStyle={styles.axis}
            xAxisLabelTextStyle={styles.axis}
            xAxisLabelsHeight={28}
            initialSpacing={6}
            endSpacing={6}
            disableScroll
            noOfSections={3}
            formatYLabel={(label) => {
              const value = Number(label);
              return Number.isFinite(value) ? `${Math.round(value)}` : '';
            }}
          />
        ) : (
          <LineChart
            data={historyData}
            data2={rayAvg}
            data3={rayMin}
            data4={rayMax}
            width={plotWidth}
            yAxisLabelWidth={axisWidth}
            height={height}
            areaChart={!guides}
            curved={false}
            adjustToWidth
            extrapolateMissingValues={false}
            color={color}
            color2={theme.colors.badgeGreen}
            color3={theme.colors.sonicSilver}
            color4={theme.colors.sandyBrown}
            startFillColor={color}
            endFillColor={theme.colors.white}
            startOpacity={0.22}
            endOpacity={0.02}
            thickness={3}
            thickness2={2.5}
            thickness3={2}
            thickness4={2}
            strokeDashArray2={[7, 5]}
            strokeDashArray3={[7, 5]}
            strokeDashArray4={[7, 5]}
            hideDataPoints={!showDots}
            dataPointsColor={color}
            dataPointsRadius={5}
            hideDataPoints2={false}
            hideDataPoints3={false}
            hideDataPoints4={false}
            rulesType="solid"
            rulesColor={theme.colors.border}
            yAxisColor={theme.colors.border}
            xAxisColor={theme.colors.border}
            yAxisTextStyle={styles.axis}
            xAxisLabelTextStyle={styles.axis}
            xAxisLabelsHeight={28}
            initialSpacing={6}
            endSpacing={guides ? 18 : 6}
            disableScroll
            noOfSections={3}
            formatYLabel={(label) => {
              const value = Number(label);
              return Number.isFinite(value) ? `${Math.round(value)}` : '';
            }}
            pointerConfig={{
              pointerStripColor: theme.colors.sandyBrown,
              pointerStripWidth: 2,
              pointerColor: color,
              radius: 7,
              pointerLabelWidth: 160,
              pointerLabelHeight: 62,
              activatePointersOnLongPress: false,
              autoAdjustPointerLabelPosition: true,
              pointerLabelComponent: (points: GiftedPoint[]) => {
                const point = points?.[0];
                if (!point || point.value == null) return null;
                return (
                  <View style={styles.pointer}>
                    <Text style={styles.pointerDate}>{point.date ? formatDateLabel(point.date) : ''}</Text>
                    <Text style={styles.pointerValue}>{formatValue(point.value)}</Text>
                  </View>
                );
              },
            }}
          />
        )
      ) : null}
      {!compareMode ? <Text style={styles.hint}>{t('chartTap')}</Text> : null}
      {guides && !compareMode ? <Text style={styles.guideNote}>{t('forecastGuidesNote')}</Text> : null}
    </View>
  );
}

export { SERIES_COLORS };

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
  },
  caption: {
    color: theme.colors.onyx,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    marginBottom: theme.spacing.sm,
    lineHeight: 24,
  },
  guidesCaption: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.sonicSilver,
    marginBottom: theme.spacing.xs,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '48%',
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  legendText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: theme.colors.eerieBlack,
    flexShrink: 1,
  },
  hint: {
    color: theme.colors.sonicSilver,
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
    marginTop: theme.spacing.xs,
  },
  guideNote: {
    color: theme.colors.sonicSilver,
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.medium,
    marginTop: theme.spacing.xs,
    lineHeight: 18,
  },
  axis: {
    color: theme.colors.eerieBlack,
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.medium,
  },
  pointer: {
    backgroundColor: theme.colors.eerieBlack,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    width: 148,
  },
  pointerDate: {
    color: theme.colors.cultured,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
  },
  pointerValue: {
    color: theme.colors.paper,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
  },
});
