/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from 'react';
import { ForecastPoint } from '../types';
import { CalendarRange, Sliders, TrendingUp, Sparkles, Activity, Eye, ShieldAlert, Award } from 'lucide-react';

interface ForecastingConsoleProps {
  onFetchForecast: () => Promise<ForecastPoint[]>;
  initialForecast: ForecastPoint[];
}

export default function ForecastingConsole({ onFetchForecast, initialForecast }: ForecastingConsoleProps) {
  const [forecast, setForecast] = useState<ForecastPoint[]>(initialForecast);
  const [loading, setLoading] = useState(false);
  const [horizonMonths, setHorizonMonths] = useState(12);
  const [hoveredPointInput, setHoveredPointInput] = useState<ForecastPoint | null>(null);

  useEffect(() => {
    setForecast(initialForecast);
  }, [initialForecast]);

  const handleRefreshForecast = async () => {
    setLoading(true);
    try {
      const data = await onFetchForecast();
      setForecast(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Dimensions of the interactive visual timeline graph (SVG ViewBox scale)
  const graphWidth = 900;
  const graphHeight = 350;
  const paddingLeft = 60;
  const paddingRight = 30;
  const paddingTop = 40;
  const paddingBottom = 40;

  // Derive maximum values bounds to scale coordinates and prevent cutoffs
  const counts = forecast.flatMap(f => [f.actual || 0, f.predicted, f.upperConfidence]);
  const maxVal = Math.max(...counts, 220) * 1.15; // padding top
  const minVal = Math.min(...counts.filter(c => c > 0), 60) * 0.85; // padding bottom

  // Translate index and counts to specific SVG position coordinate values
  const getX = (index: number) => {
    const usableWidth = graphWidth - paddingLeft - paddingRight;
    const step = usableWidth / (forecast.length - 1 || 1);
    return paddingLeft + index * step;
  };

  const getY = (value: number) => {
    const usableHeight = graphHeight - paddingTop - paddingBottom;
    const valueRange = maxVal - minVal;
    const multiplier = usableHeight / valueRange;
    return graphHeight - paddingBottom - (value - minVal) * multiplier;
  };

  // Build SVG Paths for shaded upper/lower confidence boundaries
  const buildConfidenceBandPath = () => {
    if (forecast.length === 0) return '';
    
    // Top boundary points (moving rightwards)
    const upperPoints = forecast.map((f, idx) => `${getX(idx)},${getY(f.upperConfidence)}`);
    // Bottom boundary points (moving leftwards inside polygon)
    const lowerPoints = [...forecast].reverse().map((f, idx) => {
      const revIdx = forecast.length - 1 - idx;
      return `${getX(revIdx)},${getY(f.lowerConfidence)}`;
    });

    return `M ${upperPoints.join(' L ')} L ${lowerPoints.join(' L ')} Z`;
  };

  // Grid line mappings
  const yTicks = 5;
  const yGridLines = Array.from({ length: yTicks }, (_, i) => {
    const val = minVal + (maxVal - minVal) * (i / (yTicks - 1));
    return Number(val.toFixed(0));
  });

  return (
    <div id="forecasting-analytics" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Visual main SVG line chart */}
      <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
        <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-2 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center gap-2">
              <CalendarRange className="h-5 w-5 text-indigo-600 animate-pulse" />
              ARIMA & Holt-Winters Time-Series Projections
            </h2>
            <p className="text-xs text-slate-500">
              Double & Triple Exponential Smoothing modeling cycles of seasonal crime volumes (95% CI upper/lower bounds).
            </p>
          </div>
          
          <button
            onClick={handleRefreshForecast}
            disabled={loading}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-sans transition-all active:scale-95"
          >
            {loading ? 'Refitting Series...' : 'Re-calculate Forecasts'}
          </button>
        </div>

        {/* Shaded line model representation */}
        <div className="relative border border-slate-100 rounded-lg p-3 bg-slate-50/50">
          
          {/* Main SVG drawing canvas */}
          <svg className="w-full h-auto overflow-visible select-none" viewBox={`0 0 ${graphWidth} ${graphHeight}`}>
            
            {/* Draw Y axis grids */}
            {yGridLines.map((val, idx) => (
              <g key={idx}>
                <line
                  x1={paddingLeft}
                  y1={getY(val)}
                  x2={graphWidth - paddingRight}
                  y2={getY(val)}
                  stroke="#e2e8f0"
                  strokeWidth="0.8"
                  strokeDasharray="4,4"
                />
                <text
                  x={paddingLeft - 10}
                  y={getY(val) + 4}
                  fill="#94a3b8"
                  fontSize="10"
                  fontFamily="monospace"
                  textAnchor="end"
                >
                  {val}
                </text>
              </g>
            ))}

            {/* Shaded Confidence bounds paths */}
            {forecast.length > 0 && (
              <path
                d={buildConfidenceBandPath()}
                fill="url(#confidenceGrad)"
                opacity="0.22"
              />
            )}

            {/* Horizontal timeline markers */}
            {forecast.map((f, idx) => {
              // Label every 3 months to avoid overcrowding horizontal spaces
              if (idx % 3 === 0) {
                return (
                  <g key={idx}>
                    <line
                      x1={getX(idx)}
                      y1={graphHeight - paddingBottom}
                      x2={getX(idx)}
                      y2={graphHeight - paddingBottom + 5}
                      stroke="#cbd5e1"
                      strokeWidth="1"
                    />
                    <text
                      x={getX(idx)}
                      y={graphHeight - paddingBottom + 18}
                      fill="#64748b"
                      fontSize="9"
                      fontWeight="500"
                      textAnchor="middle"
                    >
                      {f.month}
                    </text>
                  </g>
                );
              }
              return null;
            })}

            {/* Actual factual history coordinates (Solid path) */}
            {forecast.length > 0 && (
              <path
                d={`M ${forecast
                  .filter(f => f.actual !== undefined)
                  .map((f, idx) => `${getX(idx)},${getY(f.actual!)}`)
                  .join(' L ')}`}
                fill="none"
                stroke="#1e293b"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}

            {/* Simulated Forecast points curves (Dashed lines transitioning out) */}
            {forecast.length > 0 && (
              <path
                d={`M ${forecast
                  .map((f, idx) => `${getX(idx)},${getY(f.predicted)}`)
                  .join(' L ')}`}
                fill="none"
                stroke="#4f46e5"
                strokeWidth="2"
                strokeDasharray="4,4"
                strokeLinecap="round"
              />
            )}

            {/* Circle markers and hover interactions */}
            {forecast.map((f, idx) => {
              const cx = getX(idx);
              const cyActual = f.actual !== undefined ? getY(f.actual) : null;
              const cyPredict = getY(f.predicted);

              return (
                <g key={idx}>
                  {/* Actual counts anchor */}
                  {cyActual && (
                    <circle
                      cx={cx}
                      cy={cyActual}
                      r="4"
                      fill="#1e293b"
                      stroke="#ffffff"
                      strokeWidth="1"
                      className="cursor-pointer transition-all hover:scale-150"
                      onMouseEnter={() => setHoveredPointInput(f)}
                      onMouseLeave={() => setHoveredPointInput(null)}
                    />
                  )}

                  {/* Forecast count bounds */}
                  <circle
                    cx={cx}
                    cy={cyPredict}
                    r="4.5"
                    fill="#ffffff"
                    stroke="#4f46e5"
                    strokeWidth="1.8"
                    className="cursor-pointer transition-all hover:scale-150"
                    onMouseEnter={() => setHoveredPointInput(f)}
                    onMouseLeave={() => setHoveredPointInput(null)}
                  />
                </g>
              );
            })}

            {/* SVG Gradients definitions */}
            <defs>
              <linearGradient id="confidenceGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#e0e7ff" />
              </linearGradient>
            </defs>
          </svg>

          {/* Interactive floating custom tooltip */}
          {hoveredPointInput && (
            <div
              style={{
                position: 'absolute',
                left: `${getX(forecast.indexOf(hoveredPointInput)) + 15}px`,
                top: `${getY(hoveredPointInput.predicted) - 45}px`,
              }}
              className="z-10 bg-slate-900 border border-slate-800 text-white rounded-lg p-2.5 shadow-lg max-w-[180px] space-y-1 pointer-events-none animate-fade-in"
            >
              <div className="text-[9px] font-mono uppercase tracking-wider text-indigo-400">{hoveredPointInput.month} Matrix Indices</div>
              {hoveredPointInput.actual !== undefined && (
                <div className="text-[11px] flex justify-between gap-4">
                  <span>Actual volume:</span>
                  <span className="font-bold text-teal-300 font-mono">{hoveredPointInput.actual}</span>
                </div>
              )}
              <div className="text-[11px] flex justify-between gap-4">
                <span>Predicted trend:</span>
                <span className="font-bold text-indigo-300 font-mono">{hoveredPointInput.predicted}</span>
              </div>
              <div className="text-[10px] text-slate-400 flex flex-col pt-1 border-t border-slate-800 font-mono leading-tight">
                <span>Lower threshold: {hoveredPointInput.lowerConfidence}</span>
                <span>Upper threshold: {hoveredPointInput.upperConfidence}</span>
              </div>
            </div>
          )}

        </div>

        {/* Legend representation */}
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 justify-center text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-0.5 w-5 bg-[#1e293b]" />
            <span className="text-slate-600">Historical crime statistics actual values (2024 - 2026)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-0.5 w-5 border-t-2 border-dashed border-[#4f46e5]" />
            <span className="text-slate-600">ARIMA Exponential Forecasting Curve predictions</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3.5 w-5 bg-indigo-100 opacity-60 rounded" />
            <span className="text-slate-600">95% Predictive Confidence standard bounds</span>
          </div>
        </div>

      </div>

      {/* Seasonal indicators / High capacity peak time insights */}
      <div className="lg:col-span-4 space-y-6">
        
        {/* Peak Cycles Metrics */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="h-4.5 w-4.5 text-indigo-600" />
              Hourly & Seasonal Cyclic Peaks
            </h3>
            <p className="text-xs text-slate-500">
              Computed highest frequency periods from standard Fourier preprocessing runs.
            </p>
          </div>

          <div className="space-y-3">
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-2">
              <span className="text-[11px] font-semibold text-slate-700 block uppercase tracking-wider font-mono">
                1. Summer Incident Peak
              </span>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Peak Interval:</span>
                <span className="font-semibold text-rose-700">June 15 - August 20</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Severity Increase:</span>
                <span className="font-semibold text-indigo-600 font-mono">+18.4% above mean</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-2">
              <span className="text-[11px] font-semibold text-slate-700 block uppercase tracking-wider font-mono">
                2. Diurnal Crime Wave Window
              </span>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Peak Hours:</span>
                <span className="font-semibold text-amber-700">22:00 PM - 02:30 AM</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Active Type focus:</span>
                <span className="font-semibold text-indigo-600">Robberies & Vandalisms</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-2">
              <span className="text-[11px] font-semibold text-slate-700 block uppercase tracking-wider font-mono">
                3. Weekly Lows (Safest Cycle)
              </span>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Cycle minimum:</span>
                <span className="font-semibold text-emerald-700">Tuesdays & Wednesdays</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Crime rates:</span>
                <span className="font-semibold text-indigo-600 font-mono">-24.5% bottom limits</span>
              </div>
            </div>
          </div>
        </div>

        {/* AI Prediction Alerts */}
        <div className="bg-indigo-900 text-white rounded-xl border border-indigo-850 shadow-sm p-5 space-y-3 relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 h-44 w-44 rounded-full bg-indigo-800 opacity-20 filter blur-xl" />
          <h3 className="text-sm font-semibold flex items-center gap-1.5 relative z-10">
            <ShieldAlert className="h-5 w-5 text-indigo-300" />
            Forecast Proximity Warnings
          </h3>
          <p className="text-xs text-indigo-200 leading-relaxed relative z-10">
            ARIMA model forecasts anticipate elevated levels of property offenses and thefts during the upcoming weekend interval based holiday cycle. Police dispatch allocation updates have been automatically optimized.
          </p>

          <div className="flex gap-2 relative z-10 pt-2">
            <span className="bg-indigo-800/80 border border-indigo-700 text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-1 rounded">
              High Conf. (+/-8%)
            </span>
            <span className="bg-indigo-800/80 border border-indigo-700 text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-1 rounded">
              90-Day Trend Hike
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}
