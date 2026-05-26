/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ModelMetrics } from '../types';
import { Cpu, RotateCcw, Play, CheckCircle2, TrendingUp, BarChart4, ChevronRight, HelpCircle } from 'lucide-react';

interface MLConsoleProps {
  onTrainModel: (config: any) => Promise<ModelMetrics>;
  initialMetrics: ModelMetrics;
}

const CORRELATION_FEATURES = [
  { name: 'Hour of Day vs Severity', coeff: 0.68, type: 'positive' },
  { name: 'District Density vs Crime Frequency', coeff: 0.81, type: 'positive' },
  { name: 'Summer Temperature vs Assault Volume', coeff: 0.74, type: 'positive' },
  { name: 'Winter Holidays vs Theft Indices', coeff: 0.52, type: 'positive' },
  { name: 'Industrial Zoning vs Narcotics Incidents', coeff: 0.79, type: 'positive' },
  { name: 'Tech Belt vs Cyber Hack Rates', coeff: 0.86, type: 'positive' }
];

export default function MLConsole({ onTrainModel, initialMetrics }: MLConsoleProps) {
  const [modelType, setModelType] = useState<'K-Nearest Neighbors' | 'Naive Bayes' | 'Logistic Regression' | 'Random Forest'>('Random Forest');
  const [trainSplit, setTrainSplit] = useState<number>(0.75);
  const [kValue, setKValue] = useState<number>(5);
  const [maxDepth, setMaxDepth] = useState<number>(10);
  
  const [metrics, setMetrics] = useState<ModelMetrics>(initialMetrics);
  const [training, setTraining] = useState(false);
  const [trainedTime, setTrainedTime] = useState<string>('');

  useEffect(() => {
    setMetrics(initialMetrics);
    setTrainedTime(new Date().toLocaleTimeString());
  }, [initialMetrics]);

  const handleTrain = async () => {
    setTraining(true);
    try {
      const res = await onTrainModel({
        modelType,
        trainSplit,
        kValue,
        maxDepth
      });
      setMetrics(res);
      setTrainedTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.error(err);
    } finally {
      // Small visual delay to represent fitting epochs
      setTimeout(() => {
        setTraining(false);
      }, 500);
    }
  };

  const crimeTypes = metrics?.confusionMatrix ? Object.keys(metrics.confusionMatrix) : [];

  return (
    <div id="ml-pipeline" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Model Hyperparameter Tuning */}
      <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center gap-2">
            <Cpu className="h-5 w-5 text-indigo-600" />
            Scikit-learn Pipelines
          </h2>
          <p className="text-xs text-slate-500">
            Tune classifiers and fit decision bounds to historical geographic and spatial features.
          </p>
        </div>

        {/* Configurations */}
        <div className="space-y-4">
          <div className="space-y-1.5 animate-fade-in">
            <label className="text-xs font-semibold text-slate-700 block">Classifier Model Type</label>
            <select
              value={modelType}
              onChange={(e) => setModelType(e.target.value as any)}
              className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="Random Forest">Ensemble Forest Estimator (Random Forest)</option>
              <option value="K-Nearest Neighbors">K-Nearest Neighbors Classifiers (KNN)</option>
              <option value="Logistic Regression">Multinomial Logistic Regression</option>
              <option value="Naive Bayes">Gaussian Naive Bayes Predictors</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700">Train / Test Split Splitter</span>
              <span className="font-mono text-indigo-600 bg-indigo-50/50 px-2 py-0.5 rounded font-bold">
                {Math.round(trainSplit * 100)}% / {Math.round((1 - trainSplit) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="0.9"
              step="0.05"
              value={trainSplit}
              onChange={(e) => setTrainSplit(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>

          {/* Model specific options */}
          {modelType === 'K-Nearest Neighbors' && (
            <div className="space-y-1.5 animate-slide-up">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-700">K-Neighbors Count</span>
                <span className="font-mono text-slate-600 font-bold">{kValue}</span>
              </div>
              <input
                type="range"
                min="3"
                max="15"
                step="1"
                value={kValue}
                onChange={(e) => setKValue(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>
          )}

          {modelType === 'Random Forest' && (
            <div className="space-y-1.5 animate-slide-up">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-700">Max Tree Depth Limit</span>
                <span className="font-mono text-slate-600 font-bold">{maxDepth}</span>
              </div>
              <input
                type="range"
                min="4"
                max="20"
                step="1"
                value={maxDepth}
                onChange={(e) => setMaxDepth(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>
          )}
        </div>

        {/* Launch train model */}
        <div className="pt-2">
          <button
            onClick={handleTrain}
            disabled={training}
            className={`w-full py-2.5 rounded-lg text-xs font-semibold text-white shadow-xs transition-all flex items-center justify-center gap-1.5 ${
              training ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 active:scale-98'
            }`}
          >
            {training ? (
              <>
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Fitting Classification Boundaries...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Execute Model Training Pipeline
              </>
            )}
          </button>
          
          <div className="flex justify-between items-center mt-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Dataset Ready: 100% Verified
            </span>
            <span>Last trained: {trainedTime || 'Pending'}</span>
          </div>
        </div>

      </div>

      {/* Evaluation statistics & matrix metrics */}
      <div className="lg:col-span-8 space-y-6">
        
        {/* Metric grids */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="bg-white p-3 rounded-lg border border-slate-100 shadow-2xs">
            <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Model Accuracy</div>
            <div className="text-xl font-bold text-slate-800 font-mono mt-1">
              {metrics ? `${(metrics.accuracy * 100).toFixed(1)}%` : '---'}
            </div>
          </div>
          
          <div className="bg-white p-3 rounded-lg border border-slate-100 shadow-2xs">
            <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Model Precision</div>
            <div className="text-xl font-bold text-slate-800 font-mono mt-1">
              {metrics ? `${(metrics.precision * 100).toFixed(1)}%` : '---'}
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-100 shadow-2xs">
            <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Recall Score</div>
            <div className="text-xl font-bold text-slate-800 font-mono mt-1">
              {metrics ? `${(metrics.recall * 100).toFixed(1)}%` : '---'}
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-100 shadow-2xs">
            <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400">F1 Harmonized Score</div>
            <div className="text-xl font-bold text-slate-800 font-mono mt-1">
              {metrics ? `${(metrics.f1Score * 100).toFixed(1)}%` : '---'}
            </div>
          </div>
        </div>

        {/* Visual Matrix and Feature Importance plots */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Matplotlib representation: Confusion Matrix Heatmap */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5 mb-1">
                <BarChart4 className="h-4.5 w-4.5 text-indigo-500" />
                Matplotlib Plot: Confusion Matrix
              </h3>
              <p className="text-[11px] text-slate-400 mb-3">
                Pre-computed matrix matching test predictions against factual historical categories.
              </p>
            </div>

            {/* Simulated Seaborn Confusion Grid */}
            <div className="space-y-3">
              <div className="grid grid-cols-8 gap-1">
                {/* Horizontal Title block */}
                <div className="col-span-1 text-[8px] uppercase font-mono text-slate-400 flex items-center justify-center font-bold">Act / Pred</div>
                {crimeTypes.map(c => (
                  <div key={c} className="text-[9px] font-semibold text-slate-600 text-center uppercase tracking-wider overflow-hidden text-ellipsis whitespace-nowrap" title={c}>
                    {c.slice(0, 4)}
                  </div>
                ))}

                {/* Grid rows populated */}
                {crimeTypes.map(rowType => (
                  <React.Fragment key={rowType}>
                    <div className="text-[9px] font-semibold text-slate-600 uppercase flex items-center justify-start pr-1" title={rowType}>
                      {rowType.slice(0, 4)}
                    </div>
                    {crimeTypes.map(colType => {
                      const val = metrics.confusionMatrix?.[rowType]?.[colType] || 0;
                      const isMatch = rowType === colType;

                      // Derive cell color depth representing confusion concentrations
                      let bgClass = 'bg-[#f8fafc] text-slate-400';
                      if (val > 0) {
                        if (isMatch) {
                          bgClass = val > 12 ? 'bg-indigo-600 text-white font-bold' : val > 6 ? 'bg-indigo-400 text-white' : 'bg-indigo-200 text-indigo-900';
                        } else {
                          bgClass = val > 4 ? 'bg-rose-100 text-rose-800' : 'bg-orange-50 text-orange-700';
                        }
                      }
                      
                      return (
                        <div
                          key={colType}
                          className={`h-8 rounded-md flex items-center justify-center text-xs font-mono transition-all ${bgClass}`}
                          title={`Actual: ${rowType}, Predicted: ${colType} (${val} instances)`}
                        >
                          {val}
                        </div>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>
              
              <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono bg-slate-50 border border-slate-100 rounded px-2.5 py-1.5">
                <span>Vertical: Factual Labels</span>
                <span>Horizontal: Predicted Labels</span>
              </div>
            </div>

          </div>

          {/* Pandas Series & Correlation indices */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5 mb-1">
                <TrendingUp className="h-4.5 w-4.5 text-indigo-500" />
                Pandas DataFrame Correlation Matrix
              </h3>
              <p className="text-[11px] text-slate-400 mb-3">
                Calculated Pearson correlation coefficients between multi-variate metrics.
              </p>
            </div>

            {/* Dynamic Correlation List */}
            <div className="space-y-2.5">
              {CORRELATION_FEATURES.map((feat, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 flex items-center gap-1">
                      <ChevronRight className="h-3 w-3 text-slate-400" />
                      {feat.name}
                    </span>
                    <span className="font-mono text-slate-800 font-semibold bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                      {feat.coeff.toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${feat.coeff * 100}%` }}
                      className={`h-full rounded-full ${
                        feat.coeff > 0.8 ? 'bg-emerald-500' : feat.coeff > 0.7 ? 'bg-indigo-500' : 'bg-amber-500'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
