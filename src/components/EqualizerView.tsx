import React from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_EQ_BANDS, EQ_PRESETS } from '../data/catalog';

interface EqualizerViewProps {
  gains: [number, number, number, number, number];
  activePresetId: string;
  onGainChange: (bandIndex: number, gainDb: number) => void;
  onSelectPreset: (presetId: string) => void;
  onReset: () => void;
}

export const EqualizerView: React.FC<EqualizerViewProps> = ({
  gains,
  activePresetId,
  onGainChange,
  onSelectPreset,
  onReset,
}) => {
  // Build SVG frequency response polyline across the 5 bands
  const width = 520;
  const height = 110;
  const padX = 28;
  const padY = 16;

  const points = gains.map((g, i) => {
    const x = padX + (i / (gains.length - 1)) * (width - padX * 2);
    const normY = (12 - g) / 24; // +12 dB at top, -12 dB at bottom
    const y = padY + normY * (height - padY * 2);
    return { x, y };
  });

  const pathD = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;

  return (
    <section
      aria-label="5-Band Parametric Equalizer"
      className="mx-auto max-w-4xl rounded-2xl border border-white/[0.09] bg-[#0E1016]/72 p-6 backdrop-blur-xl sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-100">
            Acoustic Equalizer
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            5-band Web Audio filter bank shaping both spatial synthesis and local files.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-[#38BDF8] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>Reset Flat</span>
        </button>
      </div>

      {/* Presets */}
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Equalizer presets">
        {EQ_PRESETS.map((preset) => {
          const active = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-pressed={active}
              className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
                active
                  ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                  : 'border-white/10 bg-[#0B0D12] text-slate-300 hover:border-white/20 hover:text-slate-100'
              }`}
            >
              {preset.name}
            </button>
          );
        })}
      </div>

      {/* Frequency Response Curve */}
      <div className="mt-6 rounded-xl border border-white/[0.06] bg-[#0B0D12] p-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-28 w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="eqCurveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <line
            x1={padX}
            y1={height / 2}
            x2={width - padX}
            y2={height / 2}
            stroke="rgba(148,163,184,0.2)"
            strokeDasharray="4 4"
          />
          <path d={areaD} fill="url(#eqCurveFill)" />
          <path
            d={pathD}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((pt, idx) => (
            <circle
              key={DEFAULT_EQ_BANDS[idx].frequency}
              cx={pt.x}
              cy={pt.y}
              r="4"
              fill="#F8FAFC"
              stroke="#38BDF8"
              strokeWidth="2"
            />
          ))}
        </svg>
      </div>

      {/* 5 Band Sliders */}
      <div className="mt-6 grid grid-cols-1 divide-y divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#0B0D12] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        {DEFAULT_EQ_BANDS.map((band, index) => {
          const gain = gains[index];
          const formattedGain = `${gain > 0 ? '+' : ''}${gain.toFixed(1)} dB`;
          const fillPct = ((gain + 12) / 24) * 100;

          return (
            <div
              key={band.frequency}
              className="flex flex-col justify-between gap-3 p-4 sm:p-5"
            >
              <div className="flex items-center justify-between sm:flex-col sm:items-start sm:gap-1">
                <label
                  htmlFor={`eq-band-${band.frequency}`}
                  className="text-xs font-medium text-slate-200"
                >
                  {band.label}
                </label>
                <span className="font-mono text-xs tabular-nums text-[#38BDF8]">
                  {formattedGain}
                </span>
              </div>

              <input
                id={`eq-band-${band.frequency}`}
                type="range"
                min={-12}
                max={12}
                step={0.5}
                value={gain}
                onChange={(e) => onGainChange(index, Number(e.target.value))}
                aria-label={`${band.label} equalizer gain`}
                className="aether-slider w-full"
                style={{
                  background: `linear-gradient(to right, #38BDF8 ${fillPct}%, rgba(148,163,184,0.22) ${fillPct}%)`,
                  height: '4px',
                  borderRadius: '9999px',
                }}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
};
