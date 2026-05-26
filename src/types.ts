/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CrimeSeverity = 'Low' | 'Medium' | 'High';

export interface CrimeRecord {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
  timestamp: string; // ISO datetime
  severity: CrimeSeverity;
  precinct: string;
  description: string;
  seasonalStatus: 'Summer' | 'Winter' | 'Spring' | 'Autumn';
  anomalyFactor: number; // 0 to 1 value
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  confusionMatrix: {
    [actual: string]: {
      [predicted: string]: number;
    };
  };
}

export interface ForecastPoint {
  month: string; // "Jan", "Feb", etc.
  actual?: number;
  predicted: number;
  lowerConfidence: number;
  upperConfidence: number;
}

export interface AnomalyAlert {
  id: string;
  timestamp: string;
  type: string;
  precinct: string;
  severity: CrimeSeverity;
  likelihood: number;
  description: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface SafetyInsights {
  score: number; // 1-100 (higher is safer)
  primaryRisk: string; // Main crime risk type
  riskLevel: 'Low' | 'Caution' | 'High' | 'Critical';
  precautions: string[];
  coverage: string;
}
