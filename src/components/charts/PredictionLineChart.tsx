import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { LineChart, lineDataItem } from 'react-native-gifted-charts';
import { theme } from '../../theme/theme';
import { formatDateLabel } from '../../utils/format';
import { useI18n } from '../../i18n/I18nContext';

interface PredictionLineChartProps {
  items: { value: number; date?: string }[];
  height?: number;
  color?: string;
}

/** Dashed 7-day forecast line, salmon with a soft area fill. */
export default function PredictionLineChart({
  items,
  height = 220,
  color = theme.colors.sandyBrown,
}: PredictionLineChartProps) {
  const [width, setWidth] = useState(0);
  const { t } = useI18n();

  if (items.length === 0) return null;

  const data: lineDataItem[] = items.map((item) => ({
    value: item.value,
    label: item.date ? formatDateLabel(item.date) : '',
  }));

  return (
    <View
      style={{ width: '100%' }}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      <Text style={captionStyle}>{t('chartForecastCaption', 'The dashed line is a guess for the coming days. It is not an official price.')}</Text>
      {width > 0 ? (
        <LineChart
          data={data}
          width={width}
          height={height}
          areaChart
          adjustToWidth
          strokeDashArray={[8, 5]}
          color={color}
          startFillColor={color}
          endFillColor={theme.colors.white}
          startOpacity={0.22}
          endOpacity={0.02}
          thickness={4}
          hideDataPoints={false}
          dataPointsColor={color}
          dataPointsRadius={6}
          rulesType="solid"
          rulesColor={theme.colors.border}
          yAxisColor={theme.colors.border}
          xAxisColor={theme.colors.border}
          yAxisTextStyle={axisTextStyle}
          xAxisLabelTextStyle={axisTextStyle}
          noOfSections={3}
          formatYLabel={(label) => `${Number(label).toFixed(0)}`}
        />
      ) : null}
    </View>
  );
}

const axisTextStyle = {
  color: theme.colors.eerieBlack,
  fontSize: theme.fontSize.sm,
  fontFamily: theme.fontFamily.medium,
};

const captionStyle = {
  color: theme.colors.onyx,
  fontSize: theme.fontSize.sm,
  fontFamily: theme.fontFamily.medium,
  marginBottom: theme.spacing.sm,
  lineHeight: 22,
};
