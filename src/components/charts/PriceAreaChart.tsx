import React, { useState } from 'react';
import { View } from 'react-native';
import { LineChart, lineDataItem } from 'react-native-gifted-charts';
import { theme } from '../../theme/theme';
import { formatDateLabel } from '../../utils/format';

interface PriceAreaChartProps {
  items: { value: number; date?: string }[];
  height?: number;
  color?: string;
}

/**
 * Salmon area chart for a price history series. Implemented with
 * `LineChart` in `areaChart` mode (the installed gifted-charts version
 * exposes the area rendering through LineChart props).
 */
export default function PriceAreaChart({
  items,
  height = 180,
  color = theme.colors.salmonPink,
}: PriceAreaChartProps) {
  const [width, setWidth] = useState(0);

  if (items.length === 0) return null;

  const labelEvery = Math.max(1, Math.ceil(items.length / 5));
  const data: lineDataItem[] = items.map((item, index) => ({
    value: item.value,
    label: item.date && index % labelEvery === 0 ? formatDateLabel(item.date) : '',
  }));

  return (
    <View
      style={{ width: '100%' }}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      {width > 0 ? (
        <LineChart
          data={data}
          width={width}
          height={height}
          areaChart
          adjustToWidth
          color={color}
          startFillColor={color}
          endFillColor={theme.colors.white}
          startOpacity={0.35}
          endOpacity={0.05}
          thickness={2.5}
          hideDataPoints
          rulesType="dashed"
          rulesColor={theme.colors.border}
          yAxisColor={theme.colors.border}
          xAxisColor={theme.colors.border}
          yAxisTextStyle={axisTextStyle}
          xAxisLabelTextStyle={axisTextStyle}
          noOfSections={4}
          formatYLabel={(label) => `Rs ${Number(label).toFixed(0)}`}
        />
      ) : null}
    </View>
  );
}

const axisTextStyle = {
  color: theme.colors.spanishGray,
  fontSize: theme.fontSize.xs,
  fontFamily: theme.fontFamily.regular,
};
