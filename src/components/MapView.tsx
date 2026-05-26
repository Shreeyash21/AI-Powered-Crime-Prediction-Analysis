/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { CrimeRecord, SafetyInsights } from '../types';
import { MapPin, Shield, Users, Radio, Compass, Plus, AlertCircle, Info, RefreshCw } from 'lucide-react';

interface MapViewProps {
  crimes: CrimeRecord[];
  onAddCrimeAtCoordinate: (lat: number, lng: number, type: string) => void;
  selectedCrimeType: string;
}

export default function MapView({ crimes, onAddCrimeAtCoordinate, selectedCrimeType }: MapViewProps) {
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [showPrecincts, setShowPrecincts] = useState(true);
  const [showCoverage, setShowCoverage] = useState(false);
  
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [currentCenter, setCurrentCenter] = useState<{ lat: number; lng: number }>({ lat: 37.7725, lng: -122.4200 });
  const [safetyInsights, setSafetyInsights] = useState<SafetyInsights | null>(null);
  const [loadingSafety, setLoadingSafety] = useState(false);
  
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersGroupRef = useRef<any>(null);
  const heatmapGroupRef = useRef<any>(null);
  const precinctsGroupRef = useRef<any>(null);
  const coverageGroupRef = useRef<any>(null);
  const pinMarkerRef = useRef<any>(null);

  // Metroville precincts metadata for Leaflet GIS overlays
  const precincts = [
    { name: 'District A - Downtown', boundingBox: { lat: 37.785, lng: -122.405, r: 1200 }, color: '#3b82f6', border: '#2563eb' },
    { name: 'District B - Waterfront', boundingBox: { lat: 37.805, lng: -122.422, r: 1000 }, color: '#10b981', border: '#059669' },
    { name: 'District C - Residential', boundingBox: { lat: 37.755, lng: -122.445, r: 1400 }, color: '#eab308', border: '#d97706' },
    { name: 'District D - Industrial', boundingBox: { lat: 37.735, lng: -122.410, r: 1300 }, color: '#ef4444', border: '#dc2626' },
    { name: 'District E - Tech Corridor', boundingBox: { lat: 37.768, lng: -122.401, r: 900 }, color: '#8b5cf6', border: '#7c3aed' }
  ];

  // Dynamically load Leaflet CDN scripts and stylesheets
  useEffect(() => {
    if ((window as any).L) {
      setLeafletLoaded(true);
      return;
    }

    // Load styling
    const cssId = 'leaflet-css';
    if (!document.getElementById(cssId)) {
      const link = document.createElement('link');
      link.id = cssId;
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // Load custom popup override styles
    const styleId = 'leaflet-custom-styles';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.innerHTML = `
        .precinct-tooltip {
          background: rgba(15, 23, 42, 0.9) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          color: #ffffff !important;
          font-weight: bold !important;
          font-size: 9px !important;
          padding: 3px 6px !important;
          border-radius: 4px !important;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important;
          font-family: monospace !important;
          pointer-events: none !important;
        }
        .leaflet-tooltip-pane {
          z-index: 300 !important;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 12px !important;
          padding: 4px !important;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05) !important;
          border: 1px solid #e2e8f0 !important;
        }
        .leaflet-popup-tip {
          background: #ffffff !important;
        }
        .leaflet-container {
          font-family: inherit !important;
        }
      `;
      document.head.appendChild(style);
    }

    // Load script
    const jsId = 'leaflet-js';
    if (!document.getElementById(jsId)) {
      const script = document.createElement('script');
      script.id = jsId;
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => setLeafletLoaded(true);
      document.head.appendChild(script);
    } else {
      const interval = setInterval(() => {
        if ((window as any).L) {
          setLeafletLoaded(true);
          clearInterval(interval);
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, []);

  // Initialize Map Instance
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current || mapInstanceRef.current) return;

    const L = (window as any).L;

    // Build real zoomable street map centered on Metroville coordinates
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: true
    }).setView([37.7725, -122.4200], 12.5);

    // Apply clean Positron cartography theme matching safety dashboard design
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(map);

    mapInstanceRef.current = map;

    // Attach layers
    markersGroupRef.current = L.layerGroup().addTo(map);
    heatmapGroupRef.current = L.layerGroup().addTo(map);
    precinctsGroupRef.current = L.layerGroup().addTo(map);
    coverageGroupRef.current = L.layerGroup().addTo(map);

    // Support coordinate-clicking
    map.on('click', async (e: any) => {
      const { lat, lng } = e.latlng;
      setSelectedCoords({ lat, lng });
      setCurrentCenter(prev => {
        const dist = Math.sqrt(Math.pow(lat - prev.lat, 2) + Math.pow(lng - prev.lng, 2));
        if (dist > 0.15) {
          return { lat, lng };
        }
        return prev;
      });
      setLoadingSafety(true);

      // Render custom animated div marker on Leaflet Map
      if (pinMarkerRef.current) {
        pinMarkerRef.current.setLatLng([lat, lng]);
      } else {
        const customPin = L.divIcon({
          className: 'custom-selected-pin',
          html: `
            <div class="relative flex items-center justify-center">
              <div class="absolute -top-6">
                <svg class="h-8 w-8 text-indigo-600 drop-shadow-[0_2px_5px_rgba(99,102,241,0.5)]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                </svg>
                <div class="absolute -bottom-1 left-2 h-4 w-4 bg-indigo-500/30 rounded-full blur-xs animate-ping"></div>
              </div>
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });
        pinMarkerRef.current = L.marker([lat, lng], { icon: customPin }).addTo(map);
      }

      try {
        const response = await fetch('/api/ml/assess-safety', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng })
        });
        const data = await response.json();
        setSafetyInsights(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSafety(false);
      }
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        pinMarkerRef.current = null;
      }
    };
  }, [leafletLoaded]);

  // Remove pin marker if coordinate gets cleared out
  useEffect(() => {
    if (!leafletLoaded || !mapInstanceRef.current) return;
    if (!selectedCoords && pinMarkerRef.current) {
      pinMarkerRef.current.remove();
      pinMarkerRef.current = null;
    }
  }, [selectedCoords, leafletLoaded]);

  const handleWarp = async (lat: number, lng: number) => {
    if (!leafletLoaded || !mapInstanceRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    // Center map and fly
    mapInstanceRef.current.flyTo([lat, lng], 13);
    setSelectedCoords({ lat, lng });
    setCurrentCenter({ lat, lng });
    setLoadingSafety(true);

    if (pinMarkerRef.current) {
      pinMarkerRef.current.setLatLng([lat, lng]);
    } else {
      const customPin = L.divIcon({
        className: 'custom-selected-pin',
        html: `
          <div class="relative flex items-center justify-center">
            <div class="absolute -top-6">
              <svg class="h-8 w-8 text-indigo-600 drop-shadow-[0_2px_5px_rgba(99,102,241,0.5)]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
              </svg>
              <div class="absolute -bottom-1 left-2 h-4 w-4 bg-indigo-500/30 rounded-full blur-xs animate-ping"></div>
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });
      pinMarkerRef.current = L.marker([lat, lng], { icon: customPin }).addTo(mapInstanceRef.current);
    }

    try {
      const response = await fetch('/api/ml/assess-safety', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng })
      });
      const data = await response.json();
      setSafetyInsights(data);
    } catch (err) {
      console.error('Safety evaluation failed:', err);
    } finally {
      setLoadingSafety(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchError('');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`);
      if (!res.ok) throw new Error('Search failed');
      const data = await res.json();
      if (data && data.length > 0) {
        const item = data[0];
        const lat = parseFloat(item.lat);
        const lng = parseFloat(item.lon);
        await handleWarp(lat, lng);
      } else {
        setSearchError('Location not found. Try Mumbai, Pune, or other cities.');
      }
    } catch (err) {
      console.error(err);
      setSearchError('Search failed. Using fallback coordinates.');
    } finally {
      setSearching(false);
    }
  };

  // Render / redraw data elements based on map overlay state toggles
  useEffect(() => {
    if (!leafletLoaded || !mapInstanceRef.current) return;
    const L = (window as any).L;

    // Clear Layers
    markersGroupRef.current.clearLayers();
    heatmapGroupRef.current.clearLayers();
    precinctsGroupRef.current.clearLayers();
    coverageGroupRef.current.clearLayers();

    // Define original dataset coordinates anchor
    const defaultSF = { lat: 37.7725, lng: -122.4200 };
    const offsetLat = currentCenter.lat - defaultSF.lat;
    const offsetLng = currentCenter.lng - defaultSF.lng;

    // 1. Draw Precinct Boundaries (GIS Overlays) with dynamic translation offset
    if (showPrecincts) {
      precincts.forEach(p => {
        const adjustedLat = p.boundingBox.lat + offsetLat;
        const adjustedLng = p.boundingBox.lng + offsetLng;
        L.circle([adjustedLat, adjustedLng], {
          radius: p.boundingBox.r, 
          color: p.border,
          fillColor: p.color,
          fillOpacity: 0.12,
          weight: 1.5,
          dashArray: '4, 4',
          interactive: false
        }).bindTooltip(p.name.split(' - ')[1], { permanent: true, direction: 'center', className: 'precinct-tooltip' })
          .addTo(precinctsGroupRef.current);
      });
    }

    // Adapt crime incidents dynamically so they align visually anywhere on the world map
    const adjustedCrimes = crimes.map(c => {
      // If the crime is already close to the user's active focused region, do not shift it (it is a local manual injection)
      const distToCenter = Math.sqrt(Math.pow(c.latitude - currentCenter.lat, 2) + Math.pow(c.longitude - currentCenter.lng, 2));
      if (distToCenter < 0.15) {
        return c;
      }
      
      // If the crime coordinate belongs to the original SF/Metroville coordinate window, relocate it to the targeted global coordinates
      const distToSF = Math.sqrt(Math.pow(c.latitude - defaultSF.lat, 2) + Math.pow(c.longitude - defaultSF.lng, 2));
      if (distToSF < 0.25) {
        return {
          ...c,
          latitude: c.latitude + offsetLat,
          longitude: c.longitude + offsetLng
        };
      }
      return c;
    });

    // 2. Draw Heatmap Blending layer
    if (showHeatmap && adjustedCrimes.length > 0) {
      adjustedCrimes.forEach(crime => {
        const sizeRadius = crime.severity === 'High' ? 450 : crime.severity === 'Medium' ? 300 : 180;
        const color = crime.severity === 'High' ? '#ef4444' : crime.severity === 'Medium' ? '#eab308' : '#3b82f6';
        
        L.circle([crime.latitude, crime.longitude], {
          radius: sizeRadius,
          color: 'transparent',
          fillColor: color,
          fillOpacity: 0.08,
          interactive: false
        }).addTo(heatmapGroupRef.current);
      });
    }

    // 3. Draw Precise Hotspots (Crime point markers)
    if (showHotspots && adjustedCrimes.length > 0) {
      adjustedCrimes.forEach(crime => {
        const color = crime.severity === 'High' ? '#ef4444' : crime.severity === 'Medium' ? '#eab308' : '#3b82f6';
        L.circleMarker([crime.latitude, crime.longitude], {
          radius: 5,
          color: '#ffffff',
          weight: 1.2,
          fillColor: color,
          fillOpacity: 0.95
        }).bindPopup(`
          <div style="font-family: sans-serif; font-size: 11px; line-height: 1.4; color: #334155;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
              <strong style="color: #4338ca; font-size: 12px;">${crime.type}</strong>
              <span style="font-family: monospace; font-size: 9px; color: #94a3b8; font-weight: bold;">${crime.id}</span>
            </div>
            <div style="font-size: 10px; color: #64748b; margin-bottom: 5px;">${crime.precinct}</div>
            <hr style="margin: 4px 0; border: none; border-top: 1px solid #f1f5f9;" />
            <div style="margin-bottom: 3px;">
              Severity: <span style="font-weight: bold; color: ${color}; font-size: 10px;">${crime.severity}</span>
            </div>
            <div style="font-style: italic; color: #475569; background: #f8fafc; padding: 4px 6px; border-radius: 4px; border-left: 2.5px solid #cbd5e1;">
              "${crime.description}"
            </div>
            <div style="font-size: 9px; color: #94a3b8; margin-top: 6px; text-align: right;">
              Timeline: ${new Date(crime.timestamp).toLocaleDateString()}
            </div>
          </div>
        `).addTo(markersGroupRef.current);
      });
    }

    // 4. Draw Patrol Coverages around the translated precinct centroids
    if (showCoverage) {
      precincts.forEach((p, idx) => {
        if (idx % 2 === 0) {
          const radarLat = p.boundingBox.lat + offsetLat + 0.0035;
          const radarLng = p.boundingBox.lng + offsetLng - 0.0035;
          L.circle([radarLat, radarLng], {
            radius: 450,
            color: '#3b82f6',
            fillColor: '#60a5fa',
            fillOpacity: 0.12,
            weight: 1.2,
            interactive: false
          }).addTo(coverageGroupRef.current);

          L.circleMarker([radarLat, radarLng], {
            radius: 4.5,
            color: '#ffffff',
            weight: 1,
            fillColor: '#1d4ed8',
            fillOpacity: 1
          }).bindPopup(`<strong>Active Sector Patrol Vessel</strong><br/><span style="font-size: 10px; color: #64748b;">Aegis Mobile Dispatch Unit</span>`)
            .addTo(coverageGroupRef.current);
        }
      });
    }

  }, [crimes, showHeatmap, showHotspots, showPrecincts, showCoverage, leafletLoaded, currentCenter]);

  const executeAddIncident = () => {
    if (!selectedCoords) return;
    onAddCrimeAtCoordinate(selectedCoords.lat, selectedCoords.lng, selectedCrimeType);
    setSelectedCoords(null);
    setSafetyInsights(null);
  };

  return (
    <div id="crime-analysis-map" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Geospatial interactive map workspace */}
      <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-4 overflow-hidden relative">
        <div className="flex md:flex-row flex-col justify-between items-start md:items-center gap-2 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center gap-2">
              <Compass className="h-5 w-5 text-indigo-600 animate-spin-slow" />
              GIS Folium Interactive Map
            </h2>
            <p className="text-xs text-slate-500">
              Interactive OpenStreetMap Leaflet layers representing real-time criminal hotspots, safety sectors, the municipal districts, and response coverage bounds.
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono bg-slate-50 border border-slate-100 px-2 py-1 rounded">
            Scale: 1:25,000 Map
          </div>
        </div>

        {/* Global Location Finder / Search Bar */}
        <div className="mb-4 space-y-3 bg-slate-50 border border-slate-200/60 p-3.5 rounded-xl">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search any global city/address (e.g., Mumbai, Pune, Delhi, Tokyo...)"
                value={searchQuery}
                aria-label="Search city or address"
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white text-slate-700 outline-hidden border border-slate-300 rounded-md ring-indigo-500/20 focus:ring-2 focus:border-indigo-500 shadow-2xs font-medium placeholder-slate-400"
              />
              <MapPin className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md transition-all flex items-center gap-1 cursor-pointer active:scale-95 text-nowrap"
            >
              {searching ? (
                <>
                  <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Searching...
                </>
              ) : (
                'Search'
              )}
            </button>
          </form>

          {searchError && (
            <p className="text-[10px] text-red-500 font-medium leading-none">{searchError}</p>
          )}

          {/* Quick-Teleport preset coordinates buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/50">
            <span className="text-[10px] uppercase font-mono font-semibold text-slate-400 mr-1 flex items-center gap-1">
              <Compass className="h-3 w-3 animate-pulse" />
              Quick-Teleport:
            </span>
            {[
              { name: '📍 SF (Metroville)', lat: 37.7725, lng: -122.4200 },
              { name: '📍 Mumbai', lat: 19.0760, lng: 72.8777 },
              { name: '📍 Pune', lat: 18.5204, lng: 73.8567 },
              { name: '📍 New Delhi', lat: 28.6139, lng: 77.2090 },
              { name: '📍 Bengaluru', lat: 12.9716, lng: 77.5946 },
              { name: '📍 Tokyo', lat: 35.6762, lng: 139.6503 },
              { name: '📍 London', lat: 51.5074, lng: -0.1278 }
            ].map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => handleWarp(city.lat, city.lng)}
                className="px-2 py-1 bg-white hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 text-slate-600 rounded-md text-[10px] font-semibold transition-all shadow-3xs cursor-pointer active:scale-95"
              >
                {city.name}
              </button>
            ))}
          </div>
        </div>

        {/* Floating controls and overlay toggles */}
        <div className="flex flex-wrap gap-2 mb-4 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`px-3 py-1 text-xs rounded-md transition-all font-medium flex items-center gap-1.5 ${
              showHeatmap ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            Heatmap Multiplier
          </button>
          
          <button
            onClick={() => setShowHotspots(!showHotspots)}
            className={`px-3 py-1 text-xs rounded-md transition-all font-medium flex items-center gap-1.5 ${
              showHotspots ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            Hotspot Incidents
          </button>
          
          <button
            onClick={() => setShowPrecincts(!showPrecincts)}
            className={`px-3 py-1 text-xs rounded-md transition-all font-medium flex items-center gap-1.5 ${
              showPrecincts ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            District Precincts
          </button>
          
          <button
            onClick={() => setShowCoverage(!showCoverage)}
            className={`px-3 py-1 text-xs rounded-md transition-all font-medium flex items-center gap-1.5 ${
              showCoverage ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Satellites Patrol
          </button>
        </div>

        {/* Responsive map container */}
        <div className="relative border border-slate-200 rounded-lg bg-slate-100 overflow-hidden max-w-full">
          {!leafletLoaded && (
            <div className="absolute inset-0 z-40 bg-slate-50 flex flex-col items-center justify-center p-8 space-y-3">
              <div className="h-8 w-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <div className="text-center">
                <p className="text-xs font-semibold text-slate-700">Loading Leaflet Geospacial Layer...</p>
                <p className="text-[10px] text-slate-400">Rendering real-world streets and coordinates</p>
              </div>
            </div>
          )}
          <div
            ref={mapContainerRef}
            className="w-full h-[520px] bg-[#f1f5f9] outline-none relative z-10"
            style={{ minHeight: '520px' }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <Info className="h-3.5 w-3.5 text-slate-400" />
            Click anywhere on the map to run a Scikit-learn location assessment and forecast predictive risks.
          </span>
          <div className="flex gap-4">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> High
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" /> Medium
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Low
            </span>
          </div>
        </div>
      </div>

      {/* Side Control Predictive query panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900 tracking-tight flex items-center gap-1.5 mb-2">
            <Shield className="h-5 w-5 text-indigo-600" />
            Regional Prediction Panel
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Dynamic inference pipeline detecting local crime risk safety, hotspot proximities, and municipal police responses.
          </p>

          {!selectedCoords ? (
            <div className="border border-slate-100 rounded-lg p-6 text-center bg-slate-50/50 flex flex-col items-center justify-center min-h-[300px]">
              <div className="h-10 w-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-3">
                <MapPin className="h-5 w-5" />
              </div>
              <p className="text-xs font-medium text-slate-700 mb-1">No Location Selected</p>
              <p className="text-[11px] text-slate-400 max-w-xs leading-normal">
                Interact with the Folium preview map to select coordinates. The predictive engine will instantly run KNN multi-variate classifications.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-1">
                <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400 flex justify-between">
                  <span>Inference Point Coordinates</span>
                  <span className="text-indigo-600 font-bold font-sans">Active Pin</span>
                </div>
                <div className="text-xs font-semibold text-slate-700 font-mono">
                  Latitude: {selectedCoords.lat.toFixed(5)}
                </div>
                <div className="text-xs font-semibold text-slate-700 font-mono">
                  Longitude: {selectedCoords.lng.toFixed(5)}
                </div>
              </div>

              {loadingSafety ? (
                <div className="flex flex-col items-center justify-center p-8 border border-slate-100 rounded-lg space-y-2">
                  <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs text-slate-500">Querying Scikit-learn KNN boundary maps...</span>
                </div>
              ) : safetyInsights ? (
                <div className="space-y-4 animate-fade-in">
                  
                  {/* Safety score radial representation */}
                  <div className="border border-slate-200 rounded-lg p-4 flex flex-col items-center justify-center text-center bg-radial-gradient">
                    <div className="relative flex items-center justify-center mb-2">
                      <svg className="w-24 h-24 transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="#f1f5f9" strokeWidth="6" fill="transparent" />
                        <circle
                          cx="48"
                          cy="48"
                          r="40"
                          stroke={safetyInsights.score >= 75 ? '#10b981' : safetyInsights.score >= 50 ? '#f59e0b' : '#ef4444'}
                          strokeWidth="6"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 40}
                          strokeDashoffset={2 * Math.PI * 40 * (1 - safetyInsights.score / 100)}
                          className="transition-all duration-700 ease-out"
                        />
                      </svg>
                      <div className="absolute text-center">
                        <span className="text-2xl font-bold text-slate-800">{safetyInsights.score}</span>
                        <div className="text-[9px] uppercase font-mono tracking-wider text-slate-400">Score</div>
                      </div>
                    </div>
                    
                    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full uppercase tracking-wider ${
                      safetyInsights.riskLevel === 'Low' ? 'bg-emerald-50 text-emerald-700' :
                      safetyInsights.riskLevel === 'Caution' ? 'bg-amber-50 text-amber-700' :
                      safetyInsights.riskLevel === 'High' ? 'bg-red-50 text-red-700' : 'bg-rose-100 text-rose-800 animate-pulse'
                    }`}>
                      {safetyInsights.riskLevel} Risk Zone
                    </span>
                  </div>

                  {/* Classification variables */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                      <span className="text-slate-500">Primary Risk Vector:</span>
                      <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <span className={`h-2.5 w-2.5 rounded-full ${
                          safetyInsights.primaryRisk === 'Assault' || safetyInsights.primaryRisk === 'Robbery' ? 'bg-red-500' : 'bg-yellow-500'
                        }`} />
                        {safetyInsights.primaryRisk}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                      <span className="text-slate-500">Patrol Deployment:</span>
                      <span className="font-semibold text-slate-700">{safetyInsights.coverage}</span>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3 text-slate-400" />
                        Recommended Safety Protocols
                      </span>
                      <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
                        {safetyInsights.precautions.map((p, idx) => (
                          <li key={idx} className="leading-tight">{p}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Real-time Injector: add data directly at clicked coordinate */}
        {selectedCoords && (
          <div className="mt-4 border-t border-slate-100 pt-4 space-y-2">
            <span className="text-[11px] font-medium text-slate-500 block">
              Inject Simulated Event Here:
            </span>
            <div className="flex gap-2">
              <span className="text-[11px] bg-slate-50 border border-slate-200 px-3 py-2 rounded-md text-slate-600 font-semibold uppercase tracking-wider flex items-center gap-1 font-mono">
                Type: {selectedCrimeType}
              </span>
              <button
                onClick={executeAddIncident}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-3 py-2 rounded-md transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer outline-none"
              >
                <Plus className="h-4 w-4" />
                Register Incident
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
