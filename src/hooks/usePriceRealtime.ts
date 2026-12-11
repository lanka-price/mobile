import { useEffect, useRef } from 'react';
import type { Price } from '../types/db';
import { supabase } from '../utils/supabase';

// Supabase channels are keyed by name: reusing the same name from two hooks
// returns the same channel object, and adding `.on()` after `subscribe()`
// throws. Give every hook instance its own channel name.
let channelSeq = 0;

/**
 * Subscribes to INSERT events on the `price` table (added to the
 * supabase_realtime publication). The callback is invoked with the new row
 * so screens can live-append points to charts.
 */
export function usePriceRealtime(onInsert?: (price: Price) => void) {
  const callbackRef = useRef(onInsert);
  callbackRef.current = onInsert;

  const channelNameRef = useRef<string | null>(null);
  if (!channelNameRef.current) {
    channelSeq += 1;
    channelNameRef.current = `price-updates-${channelSeq}`;
  }

  useEffect(() => {
    const channel = supabase
      .channel(channelNameRef.current!)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'price' },
        (payload) => {
          const row = payload.new as Price;
          callbackRef.current?.(row);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
}
