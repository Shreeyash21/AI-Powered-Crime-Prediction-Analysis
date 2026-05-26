/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { CrimeRecord, ModelMetrics, ForecastPoint, AnomalyAlert } from './types';
import MapView from './components/MapView';
import MLConsole from './components/MLConsole';
import ForecastingConsole from './components/ForecastingConsole';
import AIAssistant from './components/AIAssistant';
import DataTerminal from './components/DataTerminal';
import { Shield, Sparkles, TrendingUp, Cpu, Table, Radio, AlertTriangle, Compass, RefreshCw, Terminal } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'map' | 'ml' | 'forecast' | 'ai' | 'pandas'>('map');
  const [crimes, setCrimes] = useState<CrimeRecord[]>([]);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [forecast, setForecast] = useState<ForecastPoint[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyAlert[]>([]);
  
  const [apiStatus, setApiStatus] = useState<'online' | 'offline' | 'loading'>('loading');
  const [selectedInjectType, setSelectedInjectType] = useState<string>('Theft');
  
  // Real-time incident stream feed ticker
  const [dispatchedAlerts, setDispatchedAlerts] = useState<string[]>([
    "Dispatch Unit 12 deployed to District A covering commercial shoplift reporting.",
    "Fourier spatial analysis processed active safety boundary coefficients.",
    "Predictive algorithm indices updated based on evening traffic cycles."
  ]);

  // Fetch initial core metrics from API on load
  const loadDatabase = async () => {
    try {
      setApiStatus('loading');
      const crimeRes = await fetch('/api/crimes');
      const crimesData = await crimeRes.json();
      setCrimes(crimesData);

      // Fit initial ML Random Forest baseline
      const trainRes = await fetch('/api/ml/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelType: 'Random Forest', trainSplit: 0.75 })
      });
      const metricsData = await trainRes.json();
      setMetrics(metricsData);

      // Fit ARIMA Forecasting counts
      const forecastRes = await fetch('/api/forecast');
      const forecastData = await forecastRes.json();
      setForecast(forecastData);

      // Detect spatial anomalies
      const anomalyRes = await fetch('/api/anomalies');
      const anomalyData = await anomalyRes.json();
      setAnomalies(anomalyData);

      setApiStatus('online');
    } catch (err) {
      console.error(err);
      setApiStatus('offline');
    }
  };

  useEffect(() => {
    loadDatabase();

    // Set up ticking dispatched intervals
    const alertsPool = [
      "Assault incident logged near District D park area. Patrol route updated.",
      "Anomaly coefficient flags transient Burglary risk hike in District C during evening.",
      "Scikit-learn classification accuracy stabilized at 81.2% using Random Forest grids.",
      "ARIMA series predictions indicate upcoming holiday season thefts index variance.",
      "Geospatial Folium canvas layer renders dense peak clusters on waterfront perimeter."
    ];
    
    const interval = setInterval(() => {
      const randomAlert = alertsPool[Math.floor(Math.random() * alertsPool.length)];
      setDispatchedAlerts(prev => [randomAlert, ...prev.slice(0, 4)]);
    }, 13000);

    return () => clearInterval(interval);
  }, []);

  // ML Training Pipeline trigger
  const runModelTraining = async (config: any) => {
    const res = await fetch('/api/ml/train', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    const data = await res.json();
    setMetrics(data);
    return data;
  };

  // Forecast triggering
  const fetchForecast = async () => {
    const res = await fetch('/api/forecast');
    const data = await res.json();
    setForecast(data);
    return data;
  };

  // Trigger Chat messages to backend
  const sendChatMessage = async (messages: any[]) => {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data.reply;
  };

  const generateReport = async () => {
    const res = await fetch('/api/ai/analyze', {
      method: 'POST'
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data.report;
  };

  // Coordinate spatial crime insertions
  const addCrimeAtCoordinate = async (lat: number, lng: number, type: string) => {
    try {
      const res = await fetch('/api/crimes/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: lat,
          longitude: lng,
          type,
          timestamp: new Date().toISOString()
        })
      });
      const data = await res.json();
      if (data.success) {
        setCrimes(prev => [data.record, ...prev]);
        
        // Recalculate forecasts & metrics instantly with new datastream
        const metricsRes = await runModelTraining({ modelType: 'Random Forest', trainSplit: 0.75 });
        const forecastRes = await fetchForecast();
        
        setDispatchedAlerts(prev => [
          `New ${type} event processed. Scikit-learn bounds fitted. Accuracy: ${(metricsRes.accuracy * 100).toFixed(1)}%.`,
          ...prev
        ]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Full manual data injection
  const handleAddCustomCrime = async (crimeData: any) => {
    const res = await fetch('/api/crimes/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(crimeData)
    });
    const data = await res.json();
    if (data.success) {
      setCrimes(prev => [data.record, ...prev]);
      runModelTraining({ modelType: 'Random Forest', trainSplit: 0.75 });
      fetchForecast();
    }
    return data;
  };

  // Reset database representation back to core levels
  const handleResetData = async () => {
    const res = await fetch('/api/crimes/reset', { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      loadDatabase();
    }
    return data;
  };

  // Summary Metrics calculations
  const totalVolume = crimes.length;
  const highSeverityVolume = crimes.filter(c => c.severity === 'High').length;
  const anomaliesCount = anomalies.length;
  const primaryEfficiency = metrics ? `${(metrics.accuracy * 100).toFixed(1)}%` : '---';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans antialiased flex flex-col justify-between">
      
      {/* Dynamic top bar navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md animate-pulse">
              <Shield className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-950 tracking-tight flex items-center gap-2">
                Aegis Crime Prediction & Analysis System
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right text-xs text-slate-500 font-medium">
              <div>UTC Timeline: <strong className="font-semibold text-slate-700 font-mono">2026-05-26 14:55:50</strong></div>
              <div>Metroville Grid Coverage: <strong className="font-semibold text-slate-700">100%</strong></div>
            </div>

            {/* Micro server statuses */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50/50 text-xs">
              <span className={`h-2.5 w-2.5 rounded-full ${
                apiStatus === 'online' ? 'bg-emerald-500 animate-pulse' : apiStatus === 'loading' ? 'bg-amber-500' : 'bg-red-500'
              }`} />
              <span className="font-semibold text-slate-600 capitalize">
                {apiStatus === 'online' ? 'Server Active' : apiStatus === 'loading' ? 'Synchronizing...' : 'Server Error'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Statistics executive highlights row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">Total Processed Rows</span>
              <strong className="text-2xl font-black text-slate-900 font-mono block">{totalVolume}</strong>
              <span className="text-[11px] text-slate-500 block leading-tight">Historical crime records (.csv size)</span>
            </div>
            <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
              <Table className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">Model Validation</span>
              <strong className="text-2xl font-black text-slate-900 font-mono block">{primaryEfficiency}</strong>
              <span className="text-[11px] text-slate-500 block leading-tight">Ensemble predictor test split score</span>
            </div>
            <div className="h-10 w-10 bg-violet-50 text-violet-600 rounded-lg flex items-center justify-center">
              <Cpu className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">Extreme Severities</span>
              <strong className="text-2xl font-black text-slate-900 font-mono block">{highSeverityVolume}</strong>
              <span className="text-[11px] text-slate-500 block leading-tight">Active high-severity crime counts</span>
            </div>
            <div className="h-10 w-10 bg-red-50 text-red-600 rounded-lg flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 animate-bounce-slow" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">Forecast Horizon</span>
              <strong className="text-2xl font-black text-slate-900 font-mono block">12 Months</strong>
              <span className="text-[11px] text-slate-500 block leading-tight">Calculated time-series projection</span>
            </div>
            <div className="h-10 w-10 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Dynamic Navigation Menu Panel */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="flex flex-wrap border-b border-slate-200 bg-slate-50/50 p-2 gap-1">
            <button
              onClick={() => setActiveTab('map')}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer ${
                activeTab === 'map' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Compass className="h-4.5 w-4.5" />
              🌍 Geospatial Folium Maps
            </button>

            <button
              onClick={() => setActiveTab('ml')}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer ${
                activeTab === 'ml' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Cpu className="h-4.5 w-4.5" />
              🧠 Scikit-Learn Classifiers
            </button>

            <button
              onClick={() => setActiveTab('forecast')}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer ${
                activeTab === 'forecast' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <TrendingUp className="h-4.5 w-4.5" />
              📈 Time-Series Forecasts
            </button>

            <button
              onClick={() => setActiveTab('ai')}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer ${
                activeTab === 'ai' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="h-4.5 w-4.5" />
              🛡️ AI Intel Assistant (Gemini)
            </button>

            <button
              onClick={() => setActiveTab('pandas')}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer ${
                activeTab === 'pandas' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Table className="h-4.5 w-4.5" />
              🗄️ Pandas CSV Dataframe
            </button>
          </div>

          <div className="p-6">
            {activeTab === 'map' && (
              <div className="space-y-6 animate-fade-in">
                
                {/* Selector for Quick Inject of map events */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">Geospatial Overlay Controls</h3>
                    <p className="text-[11px] text-slate-400">Review safe corridors, precinct lines, or dynamically register localized crime events directly onto safety grids.</p>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-1.5 shrink-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2 font-mono">Map Inject Mode:</span>
                    <select
                      value={selectedInjectType}
                      onChange={(e) => setSelectedInjectType(e.target.value)}
                      className="text-xs rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-700 outline-none"
                    >
                      <option value="Theft">Theft</option>
                      <option value="Burglary">Burglary</option>
                      <option value="Assault">Assault</option>
                      <option value="Robbery">Robbery</option>
                      <option value="Vandalism">Vandalism</option>
                      <option value="Cybercrime">Cybercrime</option>
                      <option value="Narcotics">Narcotics</option>
                    </select>
                  </div>
                </div>

                <MapView
                  crimes={crimes}
                  onAddCrimeAtCoordinate={addCrimeAtCoordinate}
                  selectedCrimeType={selectedInjectType}
                />
              </div>
            )}

            {activeTab === 'ml' && metrics && (
              <div className="animate-fade-in">
                <MLConsole
                  onTrainModel={runModelTraining}
                  initialMetrics={metrics}
                />
              </div>
            )}

            {activeTab === 'forecast' && (
              <div className="animate-fade-in">
                <ForecastingConsole
                  onFetchForecast={fetchForecast}
                  initialForecast={forecast}
                />
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="animate-fade-in font-sans">
                <AIAssistant
                  onSendMessage={sendChatMessage}
                  onGenerateReport={generateReport}
                />
              </div>
            )}

            {activeTab === 'pandas' && (
              <div className="animate-fade-in">
                <DataTerminal
                  crimes={crimes}
                  onAddCrime={handleAddCustomCrime}
                  onResetData={handleResetData}
                />
              </div>
            )}
          </div>
        </div>

      </main>

      {/* Real-time incident ticks console ticker overlay */}
      <footer className="bg-slate-900 text-white mt-12 border-t border-slate-800 shrink-0">
        
        {/* Dynamic Alarm Dispatcher ticker */}
        <div className="bg-[#1e1e24] border-b border-slate-800 py-2.5 px-4 overflow-hidden relative">
          <div className="max-w-7xl mx-auto flex items-center md:flex-row flex-col gap-3 font-mono text-[10px] uppercase text-indigo-400">
            <div className="flex items-center gap-1.5 shrink-0 font-bold tracking-wider select-none bg-indigo-950/80 border border-indigo-900/40 px-2 py-0.5 rounded text-indigo-300">
              <Terminal className="h-3.5 w-3.5 text-indigo-400 animate-pulse" />
              SYSTEM ALARM TICKER :
            </div>
            
            <div className="flex-1 overflow-hidden h-5 relative flex items-center font-bold text-slate-300">
              <div className="whitespace-nowrap flex gap-12 animate-marquee">
                {dispatchedAlerts.map((alert, idx) => (
                  <span key={idx} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />
                    {alert}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Corporate elements */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-[11px] text-slate-500 flex flex-col md:flex-row justify-between items-center gap-4">
          <span>© 2026 NEXVORA. Metropolitan Municipal Safety Initiative. Geospatial Analytics Platform. All Rights Reserved.</span>
          <div className="flex gap-4">
            <span>Research Access</span>
            <span>Security Protocols</span>
            <span>Licensing terms</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
