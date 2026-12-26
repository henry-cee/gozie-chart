# GOZIE CHART
**made by Gozie**
 
A responsive, installable, local-first financial charting and analysis PWA. Original GOZIE CHART brand with the familiar neutral-dark charting layout, floating favorites, watchlist pills, and compact mobile analysis sheets from the supplied references. No user account, community feed, news, or server-side profile.
 
## Independent current and historical prices (0.9.3)

- The filled price-scale marker and dotted line represent the most recent candle, even when the chart is panned back. A separate candle-colored outlined marker follows the last visible historical candle at the right edge. Off-scale prices are indicated at the pane edge; neither marker changes autoscale, and drawing handles remain interactive.
- Labels respect the actual chart type and source, and Bar Replay only uses the revealed candle series.

## Desktop refresh and provider access fallback (0.9.2)

- Desktop and mobile Watchlists both have a highlighted full-application reload button, available as soon as the initial shell renders. Local workspace data and archived candles are preserved.

- Publish all locally imported modules, including the history archive, and continuously test the Pages artifact allowlist.
- A Twelve Data key can allow some markets and deny others. Supported restricted Forex/metals symbols fall back to the labeled biquote rolling feed rather than displaying a blank chart. The app keeps the two providers' archives separate and does not blend their candles. Retrying or changing the provider key can re-check entitlement.

## Deep market history and jump to latest (0.9)

- Recent candles appear first; on the opened symbol and timeframe, cancelable background pagination targets at least 20,000 real candles, or the year 2000 if reached first. Scroll to the left edge or open Analysis → Historical candles to request additional history. The active online viewing window is capped at 100,000 candles for mobile memory safety; Bar Replay's date selector can retrieve earlier provider windows directly.
- Coinbase returns up to 300 candles per request; the app requests aligned batches and filters out-of-window data. Authorized Twelve Data history uses up to 5,000 rows per older page. Derived weekly/monthly exchange candles align with the calendar. No data before an instrument's actual inception is invented. Quote refreshes, polling and background pages merge instead of replacing previously retrieved candles.
- Browser-local IndexedDB stores archive records separately for each symbol, timeframe and feed. History remains local, and cached history is never labeled as live during an outage. Provider limits, incomplete sessions, and missing historical candles can create gaps.
- The keyless biquote forex and metals feed is a limited rolling window, not a historical archive. Dates and depth depend on the data source and entitlements. Bring a personal authorized Twelve Data key, or import one or multiple same-symbol OHLCV files. Standard CSV and HistData Generic ASCII M1 (bid OHLC, fixed UTC−5) are supported. Imported datasets are no longer truncated at 10,000 candles; large datasets are saved independently of the small workspace storage, with a bounded viewing window. Higher intervals use observed source OHLC and state that unobserved market periods are not filled. The original files and imported candles are not republished.
- A double-chevron chart button appears when the latest candle is outside the view and restores the right edge without changing time frame or zoom. In Bar Replay this targets only the latest revealed candle. Older/later historical windows can be requested without automatically exposing future bars.
- Data references: [Coinbase candle API](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-candles), [Twelve Data history](https://support.twelvedata.com/en/articles/5214728-getting-historical-data), [biquote retention](https://biquote.io/docs/), [HistData format](https://www.histdata.com/f-a-q/data-files-detailed-specification/).

## Expandable logo and position tools (0.8.1)

- The existing GOZIE CHART mark sits at the lower-left of the chart and in the watchlist header. The watchlist wordmark stays permanently expanded; the chart wordmark opens on tap, closes on a second tap, and automatically retracts after five seconds.
- Long and short positions have separate entry, target, stop and duration handles. The duration can extend before or after the entry; limits clamp to one chart bar or one price tick rather than jumping back. Touching very close handles uses the drag direction to distinguish them. Dragging the filled position or its labels moves the whole drawing and preserves the target/stop distances. Drawing cancellation restores its original coordinates.
- A live placement preview, reverse-position action, rounded labels, and independently editable price and time fields improve everyday editing. Opening/closing property tabs without changes preserves the original second-level timestamps and does not add an undo entry.
- Position statistics use only revealed market candles. When the entry is reached, the first subsequent target or stop touch closes the illustrative position; if both levels occur within one OHLC candle, the conservative stop-first assumption applies. These are drawing estimates, not broker executions or tick-level backtests.
- Interaction reference: [TradingView long position documentation](https://www.tradingview.com/support/solutions/43000517002-long-position-drawing-tool/) and [long/short position calculations](https://www.tradingview.com/support/solutions/43000475660-how-to-use-long-and-short-position-drawing-tools/). Core gestures were compared against the public Advanced Charts demo; exact parity with all proprietary behavior is not claimed.

## Fast startup and precise drawing interaction (0.7)

- The mobile symbol/timeframe action strip is rendered from saved browser state before the chart engine or market feed is ready. Reloads bypass a blocking splash; new visits retain a short branded splash.
- Touch placement commits one precise anchor on each release, with a live solid preview and persistent pending handles. The chart remains fixed during drawing and object editing. Desktop supports click placement and direct mouse drag for quick two-point shapes.
- Rectangles provide all four corner and four edge handles; horizontal and ray tools have persistent axis labels; path has a real directional arrow and double-tap completion.
- Long/short positions use independent duration, entry, target and stop handles, correctly oriented levels, price-axis labels, risk and quantity inputs and visible-candle-based illustrative statistics. Replay drawings may project into future chart space without exposing future market data.
- Refined Fibonacci direction and color bands, parallel channel fill and handles, price/time selection ranges, magnet settings, and movable floating drawing controls. These are independently implemented interactions, not a guarantee of full proprietary drawing parity.
- Workspace restore stages both records, preserves the previous in-memory workspace on failure, and verifies rollback before claiming local data was preserved.

## Bar Replay drawing lock (0.6.1)

- The highlighted Watchlist refresh button reloads the entire PWA, keeping browser-local settings, watchlists and drawings intact.
- Creating or moving drawings pauses historical playback and freezes both the replay cursor and displayed candles. Manual stepping and playback resume only after the drawing gesture completes. Simulated fills require the actual revealed candle to match the replay cursor.

## Direct market swipes and drawing stability (0.6)

- Swipe directly over the compact symbol/timeframe controls to roll through watchlist symbols and favorite timeframes; tap to open full symbol search or the interval menu. No overlay wheel.
- Drawing mode and object drags suspend native chart pan, zoom, kinetic scroll and price autoscaling; live candle repaint is deferred during the gesture, then normal chart navigation resumes.
- Independently constructed thin-line drawing glyphs with hollow handles, plus a horizontal drag-handle favorites toolbar based on the supplied reference.

## Drawing interaction and rolling chart selector (0.5)

- Continuously wrapping, independently scrolling symbol and timeframe wheels with momentum and snap; retain the old chart during fetch and commit matching candles and labels together. Abort superseded requests.
- Drawing geometry-based selection, live previews, editable anchors and body dragging, drawing axis labels, per-symbol undo/redo, and detailed Style, Text, Coordinates and Visibility properties.
- Single-tap long/short position visualization with movable target, stop, entry and duration handles, risk/reward and configurable risk inputs; no actual orders.
- Expanded channels, Fibonacci, Gann, Elliott patterns, time cycles, curves, shapes and annotations. These are independent implementations; not a guarantee of TradingView drawing tool parity.

## Mobile workspace and manual Bar Replay (0.2)
 
- Full-window chart workspace, mobile bottom navigation and bottom sheets, desktop drawing rail and watchlist panel, dark/light themes, splash screen and installable PWA.
- **Real data**: Coinbase Exchange public crypto historical candles, quote snapshots and ticker stream; Twelve Data adapter for an authorized personal API key, including forex, gold, silver, stocks, ETFs, indices and other symbols your plan covers. No fabricated candles or prices. Provider coverage and licensing are not identical to TradingView. Forex/metals and other provider-only instruments require a key. Exchange quotes may vary from broker quotes. Imported OHLCV CSV is labeled historical. Its original candle-open interval is inferred from the timestamps; unsupported finer intervals are blocked, and coarser aggregation excludes partial or gapped buckets. Irregular/unknown cadence remains explicitly labeled raw.
- Multiple timeframes and custom minute/hour/day/week aggregation, ten+ time-oriented chart styles, volume, crosshair, zoom and pan, price/time axes, log scale and snapshot.
- Drawing tools (trendline, horizontal line/ray, vertical, geometric shapes, brush/path, text, Fibonacci, position visualization and measure), magnet, per-symbol local persistence, undo/redo and object tree. Position visualization is illustrative, not an order.
- Common technical studies (SMA, EMA, WMA, Bollinger Bands, VWAP, Donchian, RSI, MACD, Stochastic, ATR, ROC, Momentum, Volume), customizable periods and colors, indicator template bundles, comparison pane, layouts, date range shortcuts.
- Watchlist creation, additions/removals, categorized search, public Coinbase product directory and authorized Twelve Data symbol search, quote-based local screener and heatmap, symbol details and current technicals.
- Browser-local price alerts while the app remains running, no background delivery promise.
- **Manual Bar Replay**: click or tap a historical starting candle, select a date/time or first/random bar; hide all future candles and advance one loaded bar at a time using play/pause, speed (0.1–10x), forward, larger step intervals and jump to live. For crypto, fetch older Coinbase history on demand. Switching resolution keeps historical time when available. Replay trading simulates long/short market fills at the currently revealed close with configurable cash and fees, separate from paper trading. Historical trades never use live quotes. The separate **strategy tester** with EMA/SMA crossover and RSI recovery strategies, date window, allocated capital, commission, slippage, optional stop/target, equity curve, net P&L, returns, drawdown, win rate, profit factor, exposure, trade list and CSV export.
- Simulated long-only paper account, positions, trade history and reset, using fresh Coinbase exchange quotes only; no real broker orders.
- CSV candle export/import, local workspace backup and restore, no API key in backup. Offline application shell and last eight historical candle caches (subject to browser storage limits).
 
## Data sources and safety
This repository is static. It has no API keys or private user data. Each browser connects directly to authorized providers. A personal Twelve Data API key can be entered under **Analysis hub → Data connections**, either session-only or remembered locally. Public redistribution/production use may require additional provider and exchange licenses. Use provider terms; do not rely on public feeds for production redistribution rights.
 
Coinbase public REST: https://docs.cdp.coinbase.com/exchange/reference/exchangerestapi_getproductcandles ; WebSocket: https://docs.cdp.coinbase.com/exchange/docs/websocket-overview. Twelve Data: https://twelvedata.com/docs. The browser-generated candle aggregates and provider-supplied data can have different update frequencies and trading calendars. The app labels cached and imported data and does not guarantee exact parity with TradingView or any broker.
 
Backtesting uses actual loaded untransformed OHLCV. The engine uses confirmed signals at bar close and enters/exits at the next bar open; if same-bar stop and target are crossed, stop takes priority. Fees are charged on each fill; the result is hypothetical. Online incomplete bars are omitted from the test. No claims of execution quality, investment performance, or advice.
 
## Run
Serve the repository with any static HTTPS server (localhost works for PWA testing).
 
```sh
npm test
python3 -m http.server 8080
```
 
The bundled Lightweight Charts™ v5.4.0 engine is Apache-2.0 licensed; attribution appears on chart and the license is in `vendor/LICENSE`. See https://www.tradingview.com/lightweight-charts/ .
 
## Deployment
The owner-approved GitHub Pages workflow validates and publishes main at https://henry-cee.github.io/gozie-chart/. It can also be hosted on any static HTTPS server. Check Actions for the current deployment result.
 
## Remaining towards complete feature parity
This is a functional initial release, **not full TradingView parity**. The following remain deliberately unclaimed: universal market coverage and identical real-time exchange feeds; complete tick/second/range data; Renko, Kagi, point-and-figure, line-break, market profile and footprint precision; all technical studies, all drawing variants and editing handles; unlimited multi-chart independent layouts; server-side notifications; script editor and general strategy language (Pine Script equivalent); advanced/custom portfolio strategies, short positions, leverage and options/futures-specific simulator, detailed fees/fill models, multi-symbol/deep backtesting and arbitrary historical ranges; economic-calendar and comprehensive fundamentals data; global streaming stock and FX entitlements; real broker integrations with secure server-side authorization. Native account-free PWA supports the existing local-first requirement; broker connectivity and push alerts would require appropriate services. News and community are intentionally excluded.

Replay workflow reference: https://www.tradingview.com/support/solutions/43000474024-how-do-i-turn-bar-replay-on/ and https://www.tradingview.com/support/solutions/43000712747-bar-replay-how-and-why-to-test-a-strategy-in-the-past/ . The replay uses actual provider or imported OHLCV and not tick-level reconstruction.


### Version 0.3

Mobile navigation now stays visible on Watchlist, Chart and Me. The chart favorites toolbar no longer contains the watchlist shortcut or close button. Dark and light appearance can be changed from Me.

Gold, silver, USD/NGN and supported forex pairs automatically use the [biquote public indicative OTC feed](https://biquote.io/docs/) when no Twelve Data key is configured. The feed has limited rolling-window historical coverage; charts show closed/stale prices explicitly, and raw export is unavailable for this feed. See [provider terms](https://api.biquote.io/terms.html). These are not OANDA or FOREX.com prices. Exact OANDA and FOREX.com broker data require their own authorized API access. Other unsupported instruments still need an authorized provider.

### Version 0.4 — video-led chart workspace
- Three persistent mobile tabs (Watchlist, Chart, Me); no Trade tab or on-chart attribution logo. The required Lightweight Charts creator notice and link remain in About/Me and the desktop workspace, and vendor/NOTICE is distributed.
- Flat mobile control strip, dual-column symbol/timeframe picker, full-screen symbol search, dark and light palettes, drag-to-position horizontal favorite drawing tools, and watchlist context menus.
- Price scale can be dragged independently of the time axis; double tap resets autoscale. Horizontal pinch and pan are handled by the chart engine, with independently handled vertical pinch. Manual scale is preserved on non-fit updates.
- Expanded original drawing implementation: editable anchors, color, width, line style, lock and removal; multi-point drawing guides for channels, pitchforks, Fibonacci levels, common chart and Elliott-wave patterns, ranges and geometric shapes. These are manual chart guides, not automatic pattern detection or exact proprietary TradingView tools. Anchored VWAP uses only available provider volume.
- TradingView's full proprietary tool suite, including advanced volume profiles/option strategies/AI tools, is not included; no placeholder tools are advertised.

The splash is pure black; the default chart uses green up candles and red down candles on black. The dedicated refresh button updates market data without reloading the workspace; pull-to-refresh is suppressed on supporting mobile browsers.
