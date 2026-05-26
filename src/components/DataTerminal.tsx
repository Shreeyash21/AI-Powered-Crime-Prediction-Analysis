/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CrimeRecord } from '../types';
import { Database, Plus, Search, Trash2, SlidersHorizontal, Table, Info, RefreshCw, FileSpreadsheet } from 'lucide-react';

interface DataTerminalProps {
  crimes: CrimeRecord[];
  onAddCrime: (crime: Partial<CrimeRecord>) => Promise<any>;
  onResetData: () => Promise<any>;
}

export default function DataTerminal({ crimes, onAddCrime, onResetData }: DataTerminalProps) {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterPrecinct, setFilterPrecinct] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // New incident parameters
  const [newType, setNewType] = useState('Theft');
  const [newLat, setNewLat] = useState('37.78500');
  const [newLng, setNewLng] = useState('-122.40500');
  const [newPrecinct, setNewPrecinct] = useState('District A - Downtown');
  const [newSeverity, setNewSeverity] = useState<'Low' | 'Medium' | 'High'>('Low');
  const [newDesc, setNewDesc] = useState('');
  
  const [registering, setRegistering] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Derive unique crime types for selectors
  const allTypes = ['ALL', ...Array.from(new Set(crimes.map(c => c.type)))];
  const allPrecincts = ['ALL', ...Array.from(new Set(crimes.map(c => c.precinct)))];

  // Filtering implementation (mimicking pandas .loc searches)
  const filteredCrimes = crimes.filter(c => {
    const matchesType = filterType === 'ALL' || c.type === filterType;
    const matchesPrecinct = filterPrecinct === 'ALL' || c.precinct === filterPrecinct;
    const matchesQuery = !searchQuery || 
                         c.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         c.description.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         c.type.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesPrecinct && matchesQuery;
  });

  // Paginated slices
  const totalPages = Math.ceil(filteredCrimes.length / pageSize) || 1;
  const paginatedCrimes = filteredCrimes.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Register crime incident handling
  const handleRegisterIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);
    try {
      await onAddCrime({
        type: newType,
        latitude: parseFloat(newLat),
        longitude: parseFloat(newLng),
        precinct: newPrecinct,
        severity: newSeverity,
        description: newDesc || `${newType} incident reported and processed into public safety database.`
      });
      setNewDesc('');
    } catch (err) {
      console.error(err);
    } finally {
      setRegistering(false);
    }
  };

  const handleResetData = async () => {
    if (!window.confirm("Restore original baseline data counts? Custom instances will be deleted.")) return;
    setResetting(true);
    try {
      await onResetData();
    } catch (err) {
      console.error(err);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div id="data-science-terminal" className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
      
      {/* Dynamic Crime CSV Spreadsheet DataFrame view */}
      <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between overflow-x-auto">
        <div>
          <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-2 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <Table className="h-5 w-5 text-indigo-600" />
                Pandas DataFrame: Historical Datasets
              </h2>
              <p className="text-xs text-slate-500">
                Explore real-time row columns, search categories, or slice spatial distributions.
              </p>
            </div>
            
            <button
              onClick={handleResetData}
              disabled={resetting}
              className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5 transition-all outline-none"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
              Reset DataFrame
            </button>
          </div>

          {/* Filtering row selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Filter Crime Type</label>
              <select
                value={filterType}
                onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-1.5 outline-none focus:border-indigo-500"
              >
                {allTypes.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Filter Precinct</label>
              <select
                value={filterPrecinct}
                onChange={(e) => { setFilterPrecinct(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-1.5 outline-none focus:border-indigo-500"
              >
                {allPrecincts.map(p => <option key={p} value={p}>{p.split(' - ')[1] || p}</option>)}
              </select>
            </div>

            <div className="space-y-1 relative">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Free Text Search</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="ID, Description..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 outline-none focus:border-indigo-500"
                />
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>

          {/* Core Table Spreadsheet structure */}
          <div className="overflow-x-auto border border-slate-100 rounded-lg">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono text-[10px] uppercase">
                  <th className="py-2.5 px-3 font-semibold">Incident ID</th>
                  <th className="py-2.5 px-3 font-semibold">Incident Type</th>
                  <th className="py-2.5 px-3 font-semibold">Severity</th>
                  <th className="py-2.5 px-3 font-semibold">Latitude / Longitude</th>
                  <th className="py-2.5 px-3 font-semibold">Precinct</th>
                  <th className="py-2.5 px-3 font-semibold">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                {paginatedCrimes.length > 0 ? (
                  paginatedCrimes.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-2.5 px-3 font-semibold font-mono text-indigo-600">{row.id}</td>
                      <td className="py-2.5 px-3 font-medium">{row.type}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold font-mono ${
                          row.severity === 'High' ? 'bg-red-50 text-red-700' :
                          row.severity === 'Medium' ? 'bg-yellow-50 text-yellow-700' : 'bg-blue-50 text-blue-700'
                        }`}>
                          {row.severity}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        {row.latitude.toFixed(4)}, {row.longitude.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{row.precinct.split(' - ')[1] || row.precinct}</td>
                      <td className="py-2.5 px-3 text-slate-500 max-w-[220px] truncate" title={row.description}>
                        {row.description}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No records matched the selected query conditions.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Paginations Controls */}
        <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            Showing <strong className="font-semibold text-slate-700">{Math.min(filteredCrimes.length, (currentPage - 1) * pageSize + 1)}</strong> to <strong className="font-semibold text-slate-700">{Math.min(filteredCrimes.length, currentPage * pageSize)}</strong> of <strong className="font-semibold text-slate-700">{filteredCrimes.length}</strong> cases.
          </div>
          
          <div className="flex gap-1.5">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 rounded border border-slate-200 hover:bg-slate-50 text-xs font-semibold disabled:opacity-40 select-none cursor-pointer"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 rounded border border-slate-200 hover:bg-slate-50 text-xs font-semibold disabled:opacity-40 select-none cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>

      </div>

      {/* Crime incident registrar / custom data point injector */}
      <div className="lg:col-span-4 space-y-6">
        
        {/* Incident Form */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="text-base font-semibold text-slate-900 tracking-tight flex items-center gap-1.5 mb-2">
            <FileSpreadsheet className="h-5 w-5 text-indigo-600" />
            Inject / Register Event
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Directly register coordinates of a crime event into the global dataframe to trigger ML training dynamically.
          </p>

          <form onSubmit={handleRegisterIncident} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Incident Type</label>
                <select
                  value={newType}
                  onChange={(e) => {
                    setNewType(e.target.value);
                    // Match severity defaults
                    const rawS: any = e.target.value === 'Assault' || e.target.value === 'Robbery' ? 'High' : 
                                    e.target.value === 'Theft' || e.target.value === 'Vandalism' ? 'Low' : 'Medium';
                    setNewSeverity(rawS);
                  }}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 outline-none focus:border-indigo-500"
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

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Severity</label>
                <select
                  value={newSeverity || 'Medium'}
                  onChange={(e) => setNewSeverity(e.target.value as any)}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 outline-none focus:border-indigo-500"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Latitude</label>
                <input
                  type="text"
                  value={newLat}
                  onChange={(e) => setNewLat(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Longitude</label>
                <input
                  type="text"
                  value={newLng}
                  onChange={(e) => setNewLng(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Precinct Division</label>
              <select
                value={newPrecinct}
                onChange={(e) => setNewPrecinct(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-1.5 outline-none focus:border-indigo-500"
              >
                <option value="District A - Downtown">District A - Downtown</option>
                <option value="District B - Waterfront">District B - Waterfront</option>
                <option value="District C - Residential">District C - Residential</option>
                <option value="District D - Industrial">District D - Industrial</option>
                <option value="District E - Tech Corridor">District E - Tech Corridor</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Description / Notes</label>
              <textarea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Incident factual records details..."
                rows={3}
                className="w-full text-xs rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500 resize-none font-sans"
              />
            </div>

            <button
              type="submit"
              disabled={registering}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg text-xs leading-normal flex items-center justify-center gap-1.5 transition-all shadow-xs disabled:bg-indigo-400 active:scale-98"
            >
              {registering ? 'Processing Transaction...' : 'Register/Inject Crime Event'}
            </button>
          </form>
        </div>

        {/* Pandas df.describe() visual representation card */}
        <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 shadow-lg p-4 font-mono text-[10.5px] leading-relaxed relative overflow-hidden">
          <div className="absolute right-2 top-2 h-7 w-7 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
            <Info className="h-4 w-4" />
          </div>
          <span className="text-indigo-400 block font-bold mb-2 uppercase text-[9px] tracking-wider border-b border-indigo-950 pb-1.5 flex items-center gap-1">
            <Database className="h-3.5 w-3.5" />
            DataFrame.info() Inspector
          </span>
          <div className="space-y-1 text-slate-300">
            <div><span className="text-slate-500">Class:</span> pandas.core.frame.DataFrame</div>
            <div><span className="text-slate-500">RangeIndex:</span> {crimes.length} entries, 0 to {crimes.length - 1}</div>
            <div><span className="text-slate-500">Columns:</span> 10 entries</div>
            <div className="text-indigo-300 font-bold border-t border-indigo-950/40 mt-1.5 pt-1.5">Column Summary:</div>
            <div className="grid grid-cols-12 gap-1 text-[9.5px] text-slate-400 border-b border-indigo-950/45 pb-1 font-bold">
              <div className="col-span-1">#</div>
              <div className="col-span-4">Column</div>
              <div className="col-span-4">Non-Null</div>
              <div className="col-span-3">Dtype</div>
            </div>
            <div className="grid grid-cols-12 gap-1 text-[9.5px]">
              <div className="col-span-1 text-slate-600">0</div>
              <div className="col-span-4">id</div>
              <div className="col-span-4 text-emerald-400">{crimes.length} non-null</div>
              <div className="col-span-3 text-slate-500">object</div>
            </div>
            <div className="grid grid-cols-12 gap-1 text-[9.5px]">
              <div className="col-span-1 text-slate-600">1</div>
              <div className="col-span-4">type</div>
              <div className="col-span-4 text-emerald-400">{crimes.length} non-null</div>
              <div className="col-span-3 text-slate-500">object (cat)</div>
            </div>
            <div className="grid grid-cols-12 gap-1 text-[9.5px]">
              <div className="col-span-1 text-slate-600">2</div>
              <div className="col-span-4">coords</div>
              <div className="col-span-4 text-emerald-400">{crimes.length} non-null</div>
              <div className="col-span-3 text-slate-500">float64</div>
            </div>
            <div className="grid grid-cols-12 gap-1 text-[9.5px]">
              <div className="col-span-1 text-slate-600">3</div>
              <div className="col-span-4">severity</div>
              <div className="col-span-4 text-emerald-400">{crimes.length} non-null</div>
              <div className="col-span-3 text-slate-500 font-bold text-slate-500">object</div>
            </div>
            <div className="grid grid-cols-12 gap-1 text-[9.5px]">
              <div className="col-span-1 text-slate-600">4</div>
              <div className="col-span-4">precinct</div>
              <div className="col-span-4 text-emerald-400">{crimes.length} non-null</div>
              <div className="col-span-3 text-slate-500">object</div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
