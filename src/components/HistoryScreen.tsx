import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { getRecentActivity } from '../database/dashboardRepository';
import type { ActivityItem } from '../models/activity';
import { formatDisplayDate } from '../utils/dates';
import { FormScreen, formStyles } from './FormScreen';

type HistoryScreenProps = {
  onBack: () => void;
  refreshToken: number;
};

export function HistoryScreen({ onBack, refreshToken }: HistoryScreenProps) {
  const database = useSQLiteContext();
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    void getRecentActivity(database, 100)
      .then((activity) => {
        if (isMounted) {
          setItems(activity);
          setError(null);
        }
      })
      .catch((loadError) => {
        console.error('Unable to load activity history', loadError);
        if (isMounted) {
          setError('Activity history could not be loaded.');
        }
      });
    return () => {
      isMounted = false;
    };
  }, [database, refreshToken]);

  return (
    <FormScreen
      onBack={onBack}
      subtitle="Your rides, refuelling, and oil changes in one timeline."
      title="Activity history"
    >
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {items.length === 0 && !error ? (
        <View style={formStyles.section}>
          <Text style={formStyles.sectionTitle}>No activity yet</Text>
          <Text style={formStyles.sectionText}>
            Your first ride, fuel entry, or oil change will appear here.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <ActivityRow item={item} key={item.id} />
          ))}
        </View>
      )}
    </FormScreen>
  );
}

export function ActivityRow({ item }: { item: ActivityItem }) {
  const symbol =
    item.kind === 'ride' ? 'R' : item.kind === 'fuel' ? 'F' : 'O';
  return (
    <View style={styles.row}>
      <View style={[styles.symbol, styles[`${item.kind}Symbol`]]}>
        <Text style={styles.symbolText}>{symbol}</Text>
      </View>
      <View style={styles.rowCopy}>
        <View style={styles.rowTop}>
          <Text style={styles.rowTitle}>{item.title}</Text>
          <Text style={styles.rowValue}>{item.value}</Text>
        </View>
        <Text style={styles.rowDetail}>{item.detail}</Text>
        <Text style={styles.rowDate}>{formatDisplayDate(item.occurredOn)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    borderRadius: 17,
    flexDirection: 'row',
    padding: 16,
  },
  symbol: {
    alignItems: 'center',
    borderRadius: 12,
    height: 39,
    justifyContent: 'center',
    marginRight: 12,
    width: 39,
  },
  rideSymbol: {
    backgroundColor: '#e8f0ff',
  },
  fuelSymbol: {
    backgroundColor: '#e4f5ec',
  },
  'oil-changeSymbol': {
    backgroundColor: '#fff0df',
  },
  symbolText: {
    color: '#354354',
    fontSize: 13,
    fontWeight: '900',
  },
  rowCopy: {
    flex: 1,
  },
  rowTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowTitle: {
    color: '#26313f',
    fontSize: 15,
    fontWeight: '800',
  },
  rowValue: {
    color: '#26313f',
    fontSize: 14,
    fontWeight: '800',
    marginLeft: 8,
  },
  rowDetail: {
    color: '#687383',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  rowDate: {
    color: '#929ba7',
    fontSize: 11,
    marginTop: 5,
  },
  error: {
    backgroundColor: '#ffe9e7',
    borderRadius: 12,
    color: '#a3291f',
    padding: 13,
  },
});
