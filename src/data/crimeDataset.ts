/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CrimeRecord, CrimeSeverity } from '../types';

const CRIME_TYPES = [
  'Burglary',
  'Theft',
  'Assault',
  'Robbery',
  'Vandalism',
  'Cybercrime',
  'Narcotics'
];

const SEVERITIES: { [key: string]: CrimeSeverity } = {
  'Burglary': 'Medium',
  'Theft': 'Low',
  'Assault': 'High',
  'Robbery': 'High',
  'Vandalism': 'Low',
  'Cybercrime': 'Medium',
  'Narcotics': 'Medium'
};

const DISTRICTS = [
  { name: 'District A - Downtown', lat: 37.785, lng: -122.405, weight: 1.4, baseCrimes: ['Robbery', 'Theft', 'Assault', 'Cybercrime'] },
  { name: 'District B - Waterfront', lat: 37.805, lng: -122.422, weight: 0.9, baseCrimes: ['Theft', 'Vandalism', 'Burglary'] },
  { name: 'District C - Residential', lat: 37.755, lng: -122.445, weight: 0.5, baseCrimes: ['Burglary', 'Vandalism'] },
  { name: 'District D - Industrial', lat: 37.735, lng: -122.410, weight: 1.2, baseCrimes: ['Narcotics', 'Burglary', 'Vandalism', 'Assault'] },
  { name: 'District E - Tech Corridor', lat: 37.768, lng: -122.401, weight: 0.6, baseCrimes: ['Cybercrime', 'Theft', 'Burglary'] }
];

// Seeded random number generator for reproducible dataset
function seededRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

export function generateHistoricalCrimes(count: number = 400): CrimeRecord[] {
  const records: CrimeRecord[] = [];
  const startTime = new Date(2024, 0, 1).getTime(); // Jan 1, 2024
  const endTime = new Date(2026, 4, 25).getTime(); // May 2026

  let seed = 42;

  for (let i = 0; i < count; i++) {
    // 1. Pick a district based on weights
    const rng1 = seededRandom(seed++);
    let districtIdx = 0;
    let sum = 0;
    const totalWeight = DISTRICTS.reduce((acc, d) => acc + d.weight, 0);
    const targetWeight = rng1 * totalWeight;
    for (let d = 0; d < DISTRICTS.length; d++) {
      sum += DISTRICTS[d].weight;
      if (targetWeight <= sum) {
        districtIdx = d;
        break;
      }
    }

    const district = DISTRICTS[districtIdx];

    // 2. Select matching crime and severity
    const rng2 = seededRandom(seed++);
    const crimeType = district.baseCrimes[Math.floor(rng2 * district.baseCrimes.length)];
    const severity = SEVERITIES[crimeType];

    // 3. Derive spatial coordinate with slight random offsets (standard deviation)
    const latOffset = (seededRandom(seed++) - 0.5) * 0.015;
    const lngOffset = (seededRandom(seed++) - 0.5) * 0.018;
    const lat = Number((district.lat + latOffset).toFixed(5));
    const lng = Number((district.lng + lngOffset).toFixed(5));

    // 4. Derive temporal stamp with seasonal offsets
    const rngTime = seededRandom(seed++);
    const timestampMs = startTime + rngTime * (endTime - startTime);
    const date = new Date(timestampMs);
    
    // Seasonal status
    const month = date.getMonth();
    let seasonalStatus: 'Summer' | 'Winter' | 'Spring' | 'Autumn' = 'Spring';
    if (month >= 5 && month <= 7) seasonalStatus = 'Summer';
    else if (month >= 8 && month <= 10) seasonalStatus = 'Autumn';
    else if (month >= 11 || month <= 1) seasonalStatus = 'Winter';

    // Highlight summer assault / robbery hikes (realistic patterns)
    let finalCrimeType = crimeType;
    if (seasonalStatus === 'Summer' && seededRandom(seed++) > 0.7 && (crimeType === 'Theft' || crimeType === 'Vandalism')) {
      finalCrimeType = 'Assault';
    }

    // 5. Build Descriptions
    const descriptions: { [key: string]: string[] } = {
      'Burglary': ['Forced entry in residential storage unit.', 'Commercial retail store breaking and entering at midnight.', 'Unauthorized entry and theft reported from local garage.'],
      'Theft': ['Shoplifting incident at local convenience store.', 'Bicycle theft from outdoor public rack.', 'Unattended wallet stolen from restaurant bar counter.'],
      'Assault': ['Physical altercation arising outside nightlife venue.', 'Minor assault reported after traffic conflict.', 'Verbal dispute escalated to physical violence.'],
      'Robbery': ['Armed street robbery targeting commercial electronics.', 'Pedestrian mugged in dark public alleyway.', 'Threat of force used to appropriate personal bag.'],
      'Vandalism': ['Graffiti tag reported on commercial storefront.', 'Property window broken with bricks.', 'Vandalized public transit ticketing terminal.'],
      'Cybercrime': ['Local company reported active ransomware attack.', 'Phishing attempt stealing corporate employee credentials.', 'Identity theft and unauthorized card withdrawals.'],
      'Narcotics': ['Illegal substance distribution detected in public park.', 'Possession of contraband during vehicle safety stop.', 'Active transaction intercepted by undercover officer.']
    };

    const descPool = descriptions[finalCrimeType];
    const descIdx = Math.floor(seededRandom(seed++) * descPool.length);
    const description = descPool[descIdx];

    // Determine anomaly factor based on unusual combined conditions (e.g. night burglary in Residential, or holiday spikes)
    const hour = date.getHours();
    const isAnomalous = (hour >= 9 && hour <= 17 && finalCrimeType === 'Robbery') || 
                          (seasonalStatus === 'Winter' && finalCrimeType === 'Narcotics' && hour < 4);
    const anomalyFactor = isAnomalous ? Number((0.65 + seededRandom(seed++) * 0.35).toFixed(2)) : Number((seededRandom(seed++) * 0.45).toFixed(2));

    records.push({
      id: `CR-${10000 + i}`,
      type: finalCrimeType,
      latitude: lat,
      longitude: lng,
      timestamp: date.toISOString(),
      severity,
      precinct: district.name,
      description,
      seasonalStatus,
      anomalyFactor
    });
  }

  return records;
}

// Mimicking Pandas Dataframe operations (Lightweight TypeScript data tool)
export class DataFrame {
  constructor(public data: CrimeRecord[]) {}

  column(colName: keyof CrimeRecord) {
    return this.data.map(item => item[colName]);
  }

  filter(predicate: (row: CrimeRecord) => boolean): DataFrame {
    return new DataFrame(this.data.filter(predicate));
  }

  groupBy(colName: keyof CrimeRecord) {
    const groups: { [key: string]: CrimeRecord[] } = {};
    this.data.forEach(row => {
      const val = String(row[colName]);
      if (!groups[val]) groups[val] = [];
      groups[val].push(row);
    });
    return groups;
  }

  describe() {
    const totalCount = this.data.length;
    const typeCounts = this.groupBy('type');
    const typeDistribution = Object.keys(typeCounts).map(type => ({
      type,
      count: typeCounts[type].length,
      percentage: Number(((typeCounts[type].length / totalCount) * 100).toFixed(1))
    })).sort((a, b) => b.count - a.count);

    const severityCounts = this.groupBy('severity');
    const seasonalCounts = this.groupBy('seasonalStatus');

    return {
      totalCount,
      typeDistribution,
      severityCounts: {
        High: severityCounts['High']?.length || 0,
        Medium: severityCounts['Medium']?.length || 0,
        Low: severityCounts['Low']?.length || 0
      },
      seasonalCounts: {
        Spring: seasonalCounts['Spring']?.length || 0,
        Summer: seasonalCounts['Summer']?.length || 0,
        Autumn: seasonalCounts['Autumn']?.length || 0,
        Winter: seasonalCounts['Winter']?.length || 0
      }
    };
  }
}
