import React, { useState } from 'react';
import { View } from 'react-native';
import { LineChart, lineDataItem } from 'react-native-gifted-charts';
import { theme } from '../../theme/theme';
import { formatDateLabel } from '../../utils/format';

interface HistoryPredictionChartProps {
  history: { date: string; value: number }[];
  prediction: { date: string; value: number }[];
  height?: number;
}

/**
 * History + dashed 7-day prediction overlay.
 * `data` is the solid salmon history line; `data2` is the dashed
 * bittersweet prediction line, padded with undefined values so it starts
 * exactly where the history ends.
 */
export default function HistoryPredictionChart({
  history,
  prediction,
  height = 240,
}: HistoryPredictionChartProps) {
  const [width, setWidth] = useState(0);

  if (history.length === 0 && prediction.length === 0) return null;

  const labelEvery = Math.max(1, Math.ceil(history.length / 5));
  const data: lineDataItem[] = history.map((point, index) => ({
    value: point.value,
    label: index % labelEvery === 0 ? formatDateLabel(point.date) : '',
  }));

  // Pad so the prediction line starts at the last history point.
  const pads: lineDataItem[] = history.length > 1 ? Array.from({ length: history.length - 1 }) : [];
  const data2: lineDataItem[] = [
    ...pads,
    ...prediction.map((point) => ({
      value: point.value,
      dataPointColor: theme.colors.bittersweet,
      dataPointRadius: 3,
    })),
  ];

  return (
    <View
      style={{ width: '100%' }}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      {width > 0 ? (
        <LineChart
          data={data}
          data2={data2}
          width={width}
          height={height}
          adjustToWidth
          color={theme.colors.salmonPink}
          color2={theme.colors.sandyBrown}
          thickness={4}
          thickness2={4}
          strokeDashArray2={[8, 5]}
          areaChart
          startFillColor={theme.colors.salmonPink}
          endFillColor={theme.colors.white}
          startOpacity={0.22}
          endOpacity={0.02}
          hideDataPoints={false}
          dataPointsColor={theme.colors.salmonPink}
          dataPointsRadius={5}
          hideDataPoints2={false}
          dataPointsColor2={theme.colors.sandyBrown}
          dataPointsRadius2={6}
          rulesType="dashed"
          rulesColor={theme.colors.border}
          yAxisColor={theme.colors.border}
          xAxisColor={theme.colors.border}
          yAxisTextStyle={axisTextStyle}
          xAxisLabelTextStyle={axisTextStyle}
          noOfSections={4}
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
