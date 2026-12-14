# XRP Oracle Analyst • research integration

This is the existing XRP Oracle Terminal shell with one integrated, free rule-based Analyst panel. The legacy Terminal markup is kept inert on this research branch. The public main branch is not changed. No Coinbase, Kalshi, CF Benchmarks, chart widget, Bitstamp, or other external provider loads. There is no HTTP market data, automated model, data storage, login, order or paid API in the Analyst.

## Try it
Open the research branch's index.html over a local static server, or open round-analyst.html directly by itself. On a phone the embedded panel also has a full-screen link. Pin the target, close and exact ticker from an authorized manual source. Arizona and UTC are explicit; a supplied XRP 15-minute ticker's encoded New York time must match the pin. Price, time and target are separate entries. Editing the round invalidates observations. Enter source age if known; receipt time alone does not establish source freshness.

For three fresh, ordered observations from one manual venue, the Analyst describes momentum and velocity. A manually measured executed-volume sample, complete 60-second proxy, or documented prior-range break and return is optional. Missing observations are clearly explained under a collapsible section. Conflicting comparable sources, target proximity/equality, expired round, stale data and spot/proxy disagreement take priority. An optional closed-round reported official value is labeled manual and cannot be independently verified. An exact YES tie requires a matching ticker and closed round, matching reported target, exact four-decimal inputs, and an explicitly confirmed at-or-above rule. No entry is a verified market signal, result or settlement prediction.

Local device speech is optional and off by default. The app refuses non-local voices and leaves all warnings visible; actual speech depends on browser and installed voices. Repeat warnings are deduplicated. Manual data is in page memory only and reload clears it.

## Verification and rollout
- Synthetic tests for 15 standalone rule cases plus embedded HTML event fixtures (node analyst-fixtures.cjs).
- Managed Chromium preview exercised the existing-shell panel, opposite fresh synthetic spots, expiry, manual tie and default voice setting. No restricted provider was used for tests.
- Responsive controls with labels and full-screen link are ready for device smoke testing. Actual iPhone layout/audio behavior and public rollout have not been certified.
- Open permissions and research context: [desktop research database](https://github.com/manuelisordia11405-web/xrp-oracle-5-desktop/tree/research/server-forecast-ledger/research/knowledge). Research branch only. The one-tick caution is not a calibrated trading threshold.

## Evidence and known limits check

The four panel questions recompute from fresh manual inputs: current event/round; a qualified explanation linking available measurements; prioritized warnings; missing or contradictory inputs. For example, a late spot read can disagree with a prior-minute average because they capture different time windows. This is a possible explanation, never proof of market cause. Optional missing-detail diagnostics are collapsed. High-priority announcements use a local device voice if available and are deduplicated, not an always-speaking narrator.

No automated indicator samples are available under the current data-rights hold. Order book signals, official CF samples, model decisions, passive capture, and settlement probability are not implemented by this panel. Near target is one display tick as an uncertainty cue. Voice requires a supported installed local voice and browser gesture; on-screen remains authoritative. The branch does not change the live Pages URL.

### Changes over time
Two snapshots from an explicitly declared comparable method can surface weakening seller-initiated volume or an approaching 60-second proxy. Output shows observed UTC times, earlier/new measured values and why it qualified. A proxy cross is a completed observation, not an early forecast. Multiple newly simultaneous contradictions are flagged as developing uncertainty. These conservative change markers are uncalibrated. Data must be freshly entered, within the round and comparable; state resets when the round changes, and nothing is persisted. An old event is not repeated as a newly emerging warning.
