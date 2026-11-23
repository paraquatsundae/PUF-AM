/**
 * Walnut blight / chill pack science & honesty copy (BE-04).
 * Moved off About — lives on Blight risk so About stays app-level.
 */
import React, { useState } from 'react';
import {
  Info,
  Book,
  Microscope,
  Activity,
  Snowflake,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function AssumptionsAndLimitsBox() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <button
          type="button"
          className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-50"
          onClick={() => setIsOpen(!isOpen)}
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Assumptions, TRV/CDF, and admin knobs</h2>
              <p className="text-xs text-slate-500">Where the model can run ahead of the evidence</p>
            </div>
          </div>
          {isOpen ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="px-5 pb-6 space-y-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900">TRV → CDF</h3>
                  <p>
                    Code: <code className="text-xs bg-slate-100 px-1 rounded">TRV ≈ height × width × 10000 / rowSpacing</code>,
                    then compressed to 0–1 as CDF. Microclimate modifiers stay <strong>off</strong> when geometry is
                    only defaults — set height, width, and spacing on the farm map (or override all three in
                    Sandbox → Research modifiers) to turn them on. Homemade index, not a validated spray TRV.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900">What we do and do <em>not</em> take from Ji et al.</h3>
                  <p>
                    Forecast / Historical <strong>do</strong> run Ji's Beta temperature curve, Gompertz
                    leaf-wetness curve, the 4-week primary-inoculum window, per-rain-event ΔY dose, and the
                    S1→S4 site cascade (including 15–21 day incubation and rain-dispersed secondary inoculum)
                    with the published coefficients. Two constants Ji left unspecified are ours: secondary
                    inoculum coefficient = 1, and S2 is treated as transient (contaminated tissue that does
                    not infect today returns to healthy). Our leaf wetness is a rain/RH proxy, not a sensor,
                    and we still feed daily mean temperature rather than mean temperature during the wet
                    period. Host growth is not modelled, so season-long severity can saturate.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900">Admin settings</h3>
                  <p>
                    <strong>Blight risk</strong> (admin): set orchard inoculum (Ji k) and the budbreak date that
                    opens the 4-week primary-inoculum window. Sandbox holds research modifiers. Dryers live under
                    <strong> Drying</strong>; water allocation under <strong>Water</strong>. Changing either
                    production term changes curves for everyone on the farm.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900">Marketing leftovers removed</h3>
                  <p>
                    Claims about research teams, continuous academic recalibration, Penman–Monteith irrigation
                    engines, harvest GDD prediction, and cultivar alerts firing “15% earlier” were not accurate
                    descriptions of the shipped code and have been dropped from this page.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

export function BlightEngineScience() {
  return (
    <div className="space-y-8">
{/* Core Models */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Book className="w-6 h-6 text-indigo-600" />
          Scientific foundation
        </h2>
        <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
          Two weather models sit behind Blight Risk and the map chill readout. They borrow ideas from published
          work; they are <strong>not</strong> peer-reviewed implementations of those papers, and several modifiers
          are engineering judgement for farm use.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Walnut blight (Ji et al. 2025 infection risk)</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Walnut blight is caused by <em>Xanthomonas arboricola</em> pv. <em>juglandis</em>. The{' '}
              <strong>Forecast and Historical</strong> charts run the mechanistic model of{' '}
              <strong>Ji et al. 2025</strong> (<em>Plant Disease</em> 109:1130–1141): rain in the four weeks after
              budbreak mobilises a finite bud-inoculum reservoir; each day's infection rate is a Beta temperature
              curve × a Gompertz leaf-wetness curve; infected sites incubate 15–21 days and then splash secondary
              inoculum on later rain. Published coefficients are frozen; farm-tunable terms are orchard inoculum{' '}
              <em>k</em> and the budbreak date (default 1 October).
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong>Inputs:</strong> daily DPIRD summaries (temperature, RH, rainfall), a leaf-wetness{' '}
              <em>estimate</em> (rain + humidity proxy until we have hourly or on-orchard wetness sensors), and a
              farm budbreak date (default 1 October — the SH mirror of Ji's 1 April California default) that
              opens the primary-inoculum window. Output is Ji's daily infection risk (fraction of tissue newly
              infected that day) — useful for spotting infection periods, not a CFU or lesion count.
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Ref: Ji et al. 2025, DOI 10.1094/PDIS-09-24-1850-RE (Adaskaveg 1998 Beta/Gompertz fits). Our
              <strong> wetness input is a proxy</strong>, so treat absolute values as relative until validated with
              WA scouting. The <em>Sandbox</em> tab is a separate legacy weather index (see below) for what-ifs,
              not the Ji model.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
              <Snowflake className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Winter chill (Dynamic Model)</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Chill portions use the <strong>Dynamic Model</strong> (Fishman / Erez): cool temperatures build an
              intermediate product that can be undone by heat; when enough intermediate accumulates it locks in as
              one chill portion. That needs <strong>hourly</strong> air temperature (°C), not daily averages.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong>Inputs:</strong> DPIRD hourly temps from the nearest regional anchor station (Manjimup,
              Pemberton, Balingup, Donnybrook — same shortlist blight uses by default). Season window{' '}
              <strong>1 Mar – 30 Sep</strong> Australia/Perth. Cultivar targets: UCANR Dynamic Model table where
              published (Chandler, Hartley, Payne); Franquette from Luedeling et al. (2009); other cultivars are
              labelled estimates.
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Refs: Fishman, Erez & Couvillon (1987); UCANR Fruit &amp; Nut Chill Portions table; Luedeling et al.
              (2009) walnut phenology / chill estimates.
            </p>
          </div>
        </div>
      </section>

      {/* How blight works */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Microscope className="w-6 h-6 text-emerald-600" />
          How the blight engine works
        </h2>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 text-sm text-slate-600 leading-relaxed">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">Forecast / Historical — Ji et al. 2025</h3>
            <p>
              These two charts run the mechanistic Ji model. Each day it computes an infection rate as{' '}
              <strong>f(T) × f(WD)</strong> — a Beta temperature response (zero below 10 °C or above 24 °C) times a
              Gompertz leaf-wetness response — and doses healthy tissue with inoculum splashed that day (the change
              in primary Y since the last rain, plus secondary inoculum from symptomatic sites). Primary rain only
              counts for four weeks after budbreak; after that the bud reservoir is spent and the epidemic, if any,
              is carried by secondary spread. There is no artificial decay/smoothing and no spray armour on these
              charts.
            </p>
            <p>
              <strong>Weather source:</strong> past days use observed DPIRD station data; the Forecast tab extends up to
              ~9 days ahead with the <strong>MET Norway</strong> Locationforecast (the same forecast source DPIRD's own
              tooling uses — DPIRD's public API is observations-only). Forecast days are marked on the chart and run
              through the identical model as observed days. If the forecast is unavailable we fall back to short-range
              persistence (last observation carried forward), clearly labelled as such.
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Temperature:</strong> fitted Beta curve (Adaskaveg 1998), peaking in the high-teens, zero
                outside 10–24 °C. Uses daily mean temperature (the paper prefers mean temperature during the wet
                period — a refinement we have not made yet).
              </li>
              <li>
                <strong>Leaf wetness:</strong> Gompertz curve over estimated wet hours. Wetness is a proxy from rain
                and humidity until hourly / on-orchard sensors land.
              </li>
              <li>
                <strong>Primary inoculum:</strong> <em>k</em>(1 − 0.916<sup>ΣR</sup>) from rain in the four weeks
                after budbreak. Farm-tunable terms live on <strong>Blight risk</strong>: orchard inoculum as
                Low / Medium / High (0.5× / 1.0× / 2.0×), and the budbreak date (default 1 October). Medium / 1 Oct
                are the baselines until bud-CFU or scouting calibration. Incubation is a real 15–21 day state flow
                (latent → symptomatic). <strong>Scout windows</strong> (yellow hazard) shade that lag when no
                spray covered the spell. <strong>Check spray</strong> (fluoro green) is the same lag after a covered
                spell. The two toggles are separate and can overlap. <strong>Latency / eruptions</strong> draws the
                incubating pool and the days symptoms surface, on a separate scale.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">Sandbox — legacy weather index (what-if only)</h3>
            <p>
              The Sandbox tab keeps the older multiplicative weather index (legacy sandbox / pre–Ji path) for scenario play. It builds a daily
              infection pressure from the factors below and folds it into a running threat score with a short memory
              (~15% decay per day). This is <strong>not</strong> the Ji model and is not used on Forecast or Historical.
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Temperature:</strong> higher weight when daily mean is roughly 12–24 °C; half weight outside
                that band (simple step, not a fitted Beta curve).
              </li>
              <li>
                <strong>Wetness:</strong> only contributes once estimated leaf wetness duration exceeds 8 hours;
                then scales with how far above 8 h it goes.
              </li>
              <li>
                <strong>Humidity:</strong> slight bump when RH &gt; 85%.
              </li>
              <li>
                <strong>Rain intensity:</strong> max hourly rain scales a splash multiplier (gentle rain ≈ 1.1×,
                heavier bursts up to 2×) — a dispersal heuristic, not measured splash kinetics.
              </li>
              <li>
                <strong>Phenology:</strong> coarse SH calendar (May–Aug dormant ×0.1, Sep bud break ×1.5, Oct bloom ×2,
                Nov–Jan post-bloom ×1, Feb–Apr shell hardening ×0.3). Optional <em>Scouted override</em> applies from
                today forward only; Sandbox can lock a stage for what-ifs. Not diary-persisted scouting yet.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">Sandbox modifiers</h3>
            <p>
              Open-air stations under-read how wet and humid a dense canopy can stay. Irrigation can wet foliage
              with no rain. Sprays (in sandbox) lose effect over time. The modifiers below nudge the{' '}
              <strong>Sandbox</strong> index in those directions — they are <strong>tunable assumptions</strong>,
              not validated WA trials, and do not affect the Ji Forecast / Historical charts.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>TRV → CDF (canopy size):</strong> Off unless the map block has explicit tree height,
                canopy width, <em>and</em> row spacing (or sandbox sets all three). Then we compute a rough TRV-style
                number and nudge RH / wetness / splash. Not a certified spray-volume calculator and not tied to
                in-canopy sensors.
              </li>
              <li>
                <strong>Irrigation type:</strong> On days with a diary irrigation event, micro-sprinklers add the
                most artificial RH/wetness; drip adds little; subsurface adds none. Meant to stop “dry station, wet
                foliage” days looking risk-free.
              </li>
              <li>
                <strong>GDD latency / secondary (experimental):</strong> Off on Forecast and Historical. In
                Sandbox you can optionally queue new infection pressure until enough growing degree-days
                accumulate, then add a secondary bump. Threshold and multiplier are defaults, not fitted to WA
                lesion data — treat as a what-if, not a field-validated latency model. Scout and check-spray
                bands on this chart are not that queue: they use the same 15–21 day field lag after the crest of
                the unsprayed baseline, so a spray program does not hide the days you should walk.
              </li>
              <li>
                <strong>Initial threat floor:</strong> Legacy <em>Sandbox</em> index only — threat starts from a small
                calibration number (default 0.02) and weather rebuilds the curve. The Ji Forecast/Historical charts
                do not use it; their primary inoculum comes from the Orchard inoculum (k) setting instead.
              </li>
              <li>
                <strong>Chemical / biological protection:</strong> Decay, rain washoff, application-method
                penalties, and efficacy % knobs exist only for the <strong>sandbox / what-if</strong> chart
                (Settings labels them as such). Forecast and Historical stay weather-driven. Diary sprays are
                timeline markers — not proof that copper or bio delivered the modelled % control in the field.
                Defaults are placeholders for scenario comparison, not MIC or rainfastness assays.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950 text-xs leading-relaxed">
            <strong>Honest limit:</strong> Forecast / Historical now run Ji's infection-rate equations and the
            S1–S4 cascade, but on a <strong>proxy wetness input</strong>, daily mean temperature rather than
            wet-period temperature, and with no local scouting calibration yet. Secondary inoculum's coefficient
            is an assumption (Ji gave none). Treat the number as a relative decision aid for this farm's weather —
            not a lab assay, lesion forecast, or regulatory advice.
          </div>
        </div>
      </section>

      {/* Tuning */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Activity className="w-6 h-6 text-amber-600" />
          Tuning (not a research programme)
        </h2>
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-3">
          <p className="text-sm text-slate-800 leading-relaxed">
            Admin users set production orchard inoculum and budbreak on <strong>Blight risk</strong>. Sandbox /
            research knobs (sensitivity, splash, experimental latency multipliers, efficacy defaults, tree
            geometry for TRV, etc.) live under <strong>Blight risk → Sandbox → Research modifiers</strong> — they
            only change Sandbox what-ifs.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            There is no separate research team, no continuous academic collaboration loop, and no automated
            re-fit against lesion surveys. If a parameter changes, it is because someone on this farm changed it
            on purpose.
          </p>
        </div>
      </section>

      {/* Local adaptation */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Info className="w-6 h-6 text-slate-600" />
          Local adaptation & phenology
        </h2>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900">WA weather</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Blight uses DPIRD <strong>daily</strong> station summaries (cached). Chill uses DPIRD{' '}
                <strong>hourly</strong> temperatures for the same regional anchors. Station choice defaults to the
                nearest of Manjimup / Pemberton / Balingup / Donnybrook to the farm map centre — not an on-block
                sensor unless you later wire one.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900">Chill season</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Chill portions accumulate only in <strong>1 Mar – 30 Sep</strong> (Perth). Outside that window the
                UI shows the completed season total. Cultivar requirements are a lookup table, not measured rest
                completion on your trees.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900">Blight phenology</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                The charts hang the tree cycle on the farm <strong>Budbreak date</strong> (default 1 October):
                bud break, bloom, post-bloom, shell hardening, then dormant, using the same susceptibilities
                as the old month table. Each change blends across 10 days rather than stepping on a calendar
                line. <strong>With tree stage</strong> multiplies the Ji index by that blend. <strong>Raw risk</strong>{' '}
                leaves the mechanistic output alone. Ji’s cascade is not rerun, and the dashboard tile stays
                on the raw index. When a day is blending between stages and infected tissue is part-way from
                latent (S3) to symptoms (S4), the tooltip says so. <strong>Set stage</strong> pins that
                factor from today; <strong>Auto</strong> keeps the blend.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900">Block geometry</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Tree height, canopy width, and row spacing feed the TRV/CDF estimate. If those map fields are
                wrong or left at defaults, canopy modifiers are guesswork on top of station weather.
              </p>
            </div>
          </div>
        </div>
      </section>

      <AssumptionsAndLimitsBox />
    </div>
  );
}

/** Collapsible host for Blight risk — keeps the page usable when closed. */
export function BlightEngineSciencePanel() {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors"
      >
        <div className="min-w-0 flex items-start gap-3">
          <Book className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-slate-900">Engine science &amp; limits</p>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Ji model, sandbox index, chill Dynamic Model, and where the knobs can run ahead of the evidence.
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
        )}
      </button>
      {open && (
        <div className="border-t border-slate-100 px-3 sm:px-5 py-5 bg-slate-50/40">
          <BlightEngineScience />
        </div>
      )}
    </div>
  );
}
