import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LineChart, lineDataItem } from 'react-native-gifted-charts';
import { theme } from '../../theme/theme';
import { formatDateLabel, formatPrice } from '../../utils/format';
import { useI18n } from '../../i18n/I18nContext';

interface PricePoint {
  value: number;
  date?: string;
}

interface PriceAreaChartProps {
  items: PricePoint[];
  height?: number;
  color?: string;
}

type ChartPoint = lineDataItem & { date?: string };

/**
 * Observed wholesale prices only. Each point is a day the market published a
 * price. Days with no report are left out, so the line is never a filled guess.
 */
export default function PriceAreaChart({
  items,
  height = 220,
  color = theme.colors.salmonPink,
}: PriceAreaChartProps) {
  const [width, setWidth] = useState(0);
  const { t } = useI18n();

  if (items.length === 0) return null;

  const labelEvery = Math.max(1, Math.ceil(items.length / 4));
  const data: ChartPoint[] = items.map((item, index) => ({
    value: item.value,
    date: item.date,
    label: item.date && index % labelEvery === 0 ? item.date.slice(8, 10) + '/' + item.date.slice(5, 7) : '',
  }));
  const showDots = items.length <= 40;
  const axisWidth = 44;
  const plotWidth = Math.max(120, width - axisWidth);

  return (
    <View
      style={styles.wrap}
      accessibilityRole="summary"
      accessibilityLabel={t('chartSummary')
        .replace('{count}', String(items.length))
        .replace('{latest}', formatPrice(items[items.length - 1]?.value))}
      onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}
    >
      <Text style={styles.caption}>{t('chartHistoryCaption')}</Text>
      {width > 0 ? (
        <LineChart
          data={data}
          width={plotWidth}
          yAxisLabelWidth={axisWidth}
          height={height}
          areaChart
          curved={false}
          adjustToWidth
          color={color}
          startFillColor={color}
          endFillColor={theme.colors.white}
          startOpacity={0.22}
          endOpacity={0.02}
          thickness={3}
          hideDataPoints={!showDots}
          dataPointsColor={color}
          dataPointsRadius={5}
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
          pointerConfig={{
            pointerStripColor: theme.colors.sandyBrown,
            pointerStripWidth: 2,
            pointerColor: color,
            radius: 7,
            pointerLabelWidth: 148,
            pointerLabelHeight: 62,
            activatePointersOnLongPress: false,
            autoAdjustPointerLabelPosition: true,
            pointerLabelComponent: (points: ChartPoint[]) => {
              const point = points?.[0];
              if (!point) return null;
              return (
                <View style={styles.pointer}>
                  <Text style={styles.pointerDate}>{point.date ? formatDateLabel(point.date) : ''}</Text>
                  <Text style={styles.pointerValue}>{formatPrice(point.value)}</Text>
                </View>
              );
            },
          }}
        />
      ) : null}
      <Text style={styles.hint}>{t('chartTap')}</Text>
    </View>
  );
}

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
  hint: {
    color: theme.colors.sonicSilver,
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
    marginTop: theme.spacing.xs,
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
    width: 140,
  },
  pointerDate: {
    color: theme.colors.cultured,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
  },
  pointerValue: {
    color: theme.colors.white,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
  },
});
