// BTC trading bot for make.fun btc-race-24h-20261201-0200
// Mean reversion: buy when price drops below its 20-bar SMA, sell when it
// rebounds above it. Long only, cash earns nothing, so we trade the big moves.
import { runBars, type Bar, type BarsState, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const SMA_WINDOW = 20;
const SIGNAL_BPS = 25;   // 0.25% from the SMA to trigger
const STOP_BPS = 50;     // 0.05% below entry to exit a loser early (0.5%)
const MAX_BUY_BPS = 5000; // buy at most 50% of equity per order

const closes = new Map<string, number[]>();
const pendingBuy = new Map<string, boolean>();
const entryPrice = new Map<string, number>();
const entryQty = new Map<string, bigint>();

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
      if (idx < SMA_WINDOW) continue;
      const ave = computeSMA(arr, idx);

      // A buy sent on the previous bar fills here: read the position from the account.
      if (pendingBuy.has(sym)) {
        for (const p of batch.account.positions) {
          if (p.symbol === sym) {
            entryPrice.set(sym, Number((p as any).cost_quote_units) / 1000000);
            entryQty.set(sym, BigInt(p.qty));
            pendingBuy.delete(sym);
          }
        }
        if (!entryQty.has(sym)) {
          // the order was refused; the signal can fire again next bar
          if (now <= ave * (1 - SIGNAL_BPS / 10000)) {
            return [{ side: 'buy', symbol: sym, notional_quote_units: state.cash / 2n, max_slippage_bps: 1000 }];
          }
          continue;
        }
      }

      const isHeld = entryQty.has(sym);
      if (isHeld) {
        const p = entryPrice.get(sym)!;
        if (now >= ave * (1 + SIGNAL_BPS / 10000) || now <= p * (1 - STOP_BPS / 10000)) {
          return [{ side: 'sell', symbol: sym, qty: entryQty.get(sym)!, max_slippage_bps: 1000 }];
        }
        continue;
      }
      if (now <= ave * (1 - SIGNAL_BPS / 10000)) {
        pendingBuy.set(sym, true);
        return [{ side: 'buy', symbol: sym, notional_quote_units: state.cash / 2n, max_slippage_bps: 1000 }];
      }
    }
    return [];
  },
});
