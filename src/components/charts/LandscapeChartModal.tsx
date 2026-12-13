import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';
import { useI18n } from '../../i18n/I18nContext';
import { formatFullDate, formatQuotedPrice } from '../../utils/format';
import CropBadge from '../icons/CropBadge';
import PriceAreaChart, { type GuideLevels } from './PriceAreaChart';
import ForecastEstimateCards from './ForecastEstimateCards';
import { forecastGuideLevels } from './alignSeries';
import { getForecastForSeries } from '../../forecast/ForecastProvider';
import { supabase } from '../../utils/supabase';
import { localizeMarketName } from '../../i18n/marketNames';

type Point = { value: number; date?: string };

type Props = {
  visible: boolean;
  onClose: () => void;
  commodityId?: number;
  commodityName: string;
  marketId?: number | null;
  marketName?: string | null;
  unit?: string | null;
  items: Point[];
  language: 'en' | 'si' | 'ta';
  /** Precomputed guides from Detail (model or last published range). */
  guides?: GuideLevels | null;
  guidesFromForecast?: boolean;
};

/** Full-screen chart for one crop. Recorded series + optional 3 forecast guide lines. */
export default function LandscapeChartModal({
  visible,
  onClose,
  commodityId,
  commodityName,
  marketId,
  marketName,
  unit,
  items,
  language,
  guides: guidesProp = null,
  guidesFromForecast: guidesFromForecastProp = false,
}: Props) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const localizedName = t(`crop_${commodityName.replace(/\s+/g, '')}`, commodityName);
  const latest = items[items.length - 1];
  const [guides, setGuides] = useState<GuideLevels | null>(guidesProp);
  const [guidesFromForecast, setGuidesFromForecast] = useState(guidesFromForecastProp);

  useEffect(() => {
    if (guidesProp) {
      setGuides(guidesProp);
      setGuidesFromForecast(guidesFromForecastProp);
      return;
    }
    if (!visible || commodityId == null || marketId == null) {
      setGuides(null);
      setGuidesFromForecast(false);
      return;
    }
    let cancelled = false;
    getForecastForSeries(supabase as never, {
      commodityId,
      marketId,
      product: commodityName,
      market: marketName ?? '',
    })
      .then((rows) => {
        if (cancelled) return;
        const levels = forecastGuideLevels(rows.map((row) => ({ predictedPrice: row.predictedPrice })));
        setGuides(levels);
        setGuidesFromForecast(Boolean(levels));
      })
      .catch(() => {
        if (!cancelled) {
          setGuides(null);
          setGuidesFromForecast(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [visible, commodityId, marketId, commodityName, marketName, guidesProp, guidesFromForecastProp]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View
        style={[
          styles.screen,
          {
            paddingTop: insets.top + theme.spacing.sm,
            paddingBottom: insets.bottom + theme.spacing.md,
            paddingLeft: insets.left + theme.spacing.lg,
            paddingRight: insets.right + theme.spacing.lg,
          },
        ]}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel={t('close', 'Close')}
          >
            <Ionicons name="chevron-back" size={22} color={theme.colors.forest} />
          </Pressable>
          <View style={styles.titleBlock}>
            <View style={styles.titleRow}>
              <CropBadge name={commodityName} size={36} />
              <View style={styles.titleCopy}>
                <Text style={styles.title} numberOfLines={1}>
                  {localizedName}
                </Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {[
                    marketName ? localizeMarketName(marketName, t) : null,
                    t('recordedPricesOnly', 'Recorded prices'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {latest ? (
          <Text style={styles.latestLine}>
            {t('lastPriceLabel', 'Last price')}: {latest.date ? formatFullDate(latest.date, language) : ''}
            {', '}
            {formatQuotedPrice(latest.value, unit)}
          </Text>
        ) : null}

        <View style={[styles.chartCard, { minHeight: landscape ? height * 0.48 : 260 }]}>
          <PriceAreaChart
            items={items}
            guides={landscape ? guides : null}
            height={landscape ? Math.max(200, height * 0.4) : 240}
            color={theme.colors.forest}
            compact
          />
        </View>

        {landscape && guides ? (
          <ForecastEstimateCards guides={guides} fromForecast={guidesFromForecast} />
        ) : null}

        <Text style={styles.footnote}>
          {landscape && guides ? t('forecastGuidesNote') : t('notAForecast')}
          {!landscape ? ` · ${t('rotateForLarger', 'Rotate for a larger chart')}` : ''}
        </Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.cultured,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  titleCopy: {
    flex: 1,
  },
  title: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xl,
    lineHeight: 32,
    color: theme.colors.forest,
  },
  subtitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    lineHeight: 22,
    color: theme.colors.sonicSilver,
  },
  latestLine: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.sm,
    lineHeight: 24,
    color: theme.colors.eerieBlack,
    marginBottom: theme.spacing.sm,
    textAlign: 'right',
  },
  chartCard: {
    flexGrow: 1,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.paper,
    padding: theme.spacing.md,
  },
  footnote: {
    marginTop: theme.spacing.md,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    lineHeight: 20,
    color: theme.colors.sonicSilver,
  },
});
