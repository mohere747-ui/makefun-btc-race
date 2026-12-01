// BTC trading bot for make.fun btc-race-24h-20261201-0200
// Mean reversion: buy when price drops below its 20-bar SMA, sell when it
// rebounds above it. Long only, cash earns nothing, so we trade the big moves.
import { BPS, runBars, type Bar, type BarsState, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const SMA_WINDOW = 20;
const SIGNAL_BPS = 25;  // 0.25% from the SMA to trigger // 0.25% from the SMA to trigger
const MAX_BUY_BPS = 5000; // buy at most 50% of equity per order

const closes = new Map<string, number[]>();
const held = new Map<string, { entryBar: number; entryPrice: number }>();

function getCloses(symbol: string): number[] {
  let arr = closes.get(symbol);
  if (arr === undefined) { arr = []; closes.set(symbol, arr); }
  return arr;
}

function computeSMA(closesArr: number[], idx: number): number {
  const start = idx - SMA_WINDOW + 1;
  let sum = 0;
  for (let j = start; j <= idx; j++) sum += closesArr[j];
  return sum / (idx - start + 1);
}

await runBars({
  onBatch(state, batch) {
    for (const bar of batch.bars) {
      const sym = bar.symbol;
      const arr = getCloses(sym);
      const now = Number(bar.c);
      arr.push(now);
      const idx = arr.length - 1;
      const ave = computeSMA(arr, idx);
      const signal = held.get(sym);
      if (signal === undefined) {
        if (idx >= SMA_WINDOW && now <= ave * (1 - SIGNAL_BPS / 10000)) {
          // buy at the NEXT open with half of our cash
          const buy: BuyInput = {
            side: 'buy',
            symbol: sym,
            notional_quote_units: (state.cash / 2n) / 1000000n,
            max_slippage_bps: 1000,
          };
          return [buy];
        }
        return [];
      }
      // holding: exit if price rallies back above SMA + signal, or drops 5% below entry
      const entry = signal.entryPrice;
      if (now >= ave * (1 + SIGNAL_BPS / 10000)) {
        return [{ side: 'sell', symbol: sym, qty: signal.entryQty, max_slippage_bps: 1000 }];
      }
      if (now <= entry * 0.95) {
        return [{ side: 'sell', symbol: sym, qty: signal.entryQty, max_slippage_bps: 1000 }];
      }
      return [];
    }
    return [];
  },
});
