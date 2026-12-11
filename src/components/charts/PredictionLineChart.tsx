import React, { useState } from 'react';
import { View } from 'react-native';
import { LineChart, lineDataItem } from 'react-native-gifted-charts';
import { theme } from '../../theme/theme';
import { formatDateLabel } from '../../utils/format';

interface PredictionLineChartProps {
  items: { value: number; date?: string }[];
  height?: number;
  color?: string;
}

/** Dashed 7-day forecast line, salmon with a soft area fill. */
export default function PredictionLineChart({
  items,
  height = 170,
  color = theme.colors.salmonPink,
}: PredictionLineChartProps) {
  const [width, setWidth] = useState(0);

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
      {width > 0 ? (
        <LineChart
          data={data}
          width={width}
          height={height}
          areaChart
          adjustToWidth
          strokeDashArray={[6, 4]}
          color={color}
          startFillColor={color}
          endFillColor={theme.colors.white}
          startOpacity={0.3}
          endOpacity={0.05}
          thickness={2.5}
          hideDataPoints
          rulesType="dashed"
          rulesColor={theme.colors.border}
          yAxisColor={theme.colors.border}
          xAxisColor={theme.colors.border}
          yAxisTextStyle={axisTextStyle}
          xAxisLabelTextStyle={axisTextStyle}
          noOfSections={3}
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
