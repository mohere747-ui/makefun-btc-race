# makefun-btc-race

BTC trading bot for the make.fun competition **Race a BTC trading bot live for 24 hours** ([bounty/btc-race-24h-20261201-0200](https://make.fun/bounty/btc-race-24h-20261201-0200)).

[![make.fun badge](https://make.fun/badge/btc-race-24h-20261201-0200.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261201-0200/mohere747-ui/makefun-btc-race/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261201-0200/mohere747-ui/makefun-btc-race/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200)

## Strategy

Mean reversion on Coinbase Wrapped BTC (cbBTC) against USDC, minute by minute:
buy when the price closes more than 0.25% below its 20-bar SMA, sell when the
price rallies back above the SMA (+0.25%) or drops 0.5% below the entry price.

Long only, up to 50% of equity per order. Cash never earns, so we trade the
big moves; the dev window is in the kit and local grades are run with
`makefun grade-local`.
