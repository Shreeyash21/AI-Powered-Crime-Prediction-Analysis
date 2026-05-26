/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { generateHistoricalCrimes, DataFrame } from "./src/data/crimeDataset";
import { trainAndEvaluateModel, runTimeSeriesForecast, assessRegionalSafety, detectAnomalies } from "./src/ml/predictiveEngine";
import { CrimeRecord } from "./src/types";

// In-memory crime dataset store
let clientCrimeDataset: CrimeRecord[] = generateHistoricalCrimes(350);

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is missing. Click on Settings > Secrets to configure.");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API 1: Healthcheck
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", datasetSize: clientCrimeDataset.length });
  });

  // API 2: Get dataset
  app.get("/api/crimes", (req, res) => {
    res.json(clientCrimeDataset);
  });

  // API 3: Update / Upload dataset records
  app.post("/api/crimes/reset", (req, res) => {
    clientCrimeDataset = generateHistoricalCrimes(350);
    res.json({ success: true, count: clientCrimeDataset.length });
  });

  app.post("/api/crimes/add", (req, res) => {
    const record = req.body;
    if (record && record.type && record.latitude && record.longitude) {
      const newRecord: CrimeRecord = {
        id: `CR-${Date.now().toString().slice(-5)}`,
        type: record.type,
        latitude: parseFloat(record.latitude),
        longitude: parseFloat(record.longitude),
        timestamp: record.timestamp || new Date().toISOString(),
        severity: record.severity || 'Medium',
        precinct: record.precinct || 'District A - Downtown',
        description: record.description || 'Custom added safety incident.',
        seasonalStatus: record.seasonalStatus || 'Spring',
        anomalyFactor: parseFloat(record.anomalyFactor || '0.2')
      };
      clientCrimeDataset.unshift(newRecord);
      return res.json({ success: true, record: newRecord });
    }
    res.status(400).json({ error: "Missing required crime coordinates or type fields" });
  });

  // API 4: Train / Run ML model parameters
  app.post("/api/ml/train", (req, res) => {
    const { modelType, trainSplit, kValue, maxDepth } = req.body;
    try {
      const metrics = trainAndEvaluateModel(clientCrimeDataset, {
        modelType: modelType || 'Random Forest',
        trainSplit: trainSplit || 0.75,
        kValue: kValue || 5,
        maxDepth: maxDepth || 10
      });
      res.json(metrics);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Model evaluation failed" });
    }
  });

  // API 5: Assess regional safety coordinate (map markers click)
  app.post("/api/ml/assess-safety", (req, res) => {
    const { lat, lng } = req.body;
    if (!lat || !lng) {
      return res.status(400).json({ error: "Missing coordinates" });
    }
    const safety = assessRegionalSafety(clientCrimeDataset, lat, lng);
    res.json(safety);
  });

  // API 6: Holt-Winters projection (Time-series forecast)
  app.get("/api/forecast", (req, res) => {
    const forecast = runTimeSeriesForecast(clientCrimeDataset, 12);
    res.json(forecast);
  });

  // API 7: Detect active anomalies from global dataframe
  app.get("/api/anomalies", (req, res) => {
    const anomalies = detectAnomalies(clientCrimeDataset);
    res.json(anomalies);
  });

  // API 8: AI Analysis / Public Safety Directives using Gemini 3.5-flash
  app.post("/api/ai/analyze", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const df = new DataFrame(clientCrimeDataset);
      const metricsSummary = df.describe();

      const prompt = `You are a Senior Geospatial Data Analyst. Analyze the current crime patterns for the metropolis of Metroville based on this summary data:
- Total Crime Volume: ${metricsSummary.totalCount} events.
- Top Crime Categories & distribution: ${JSON.stringify(metricsSummary.typeDistribution)}
- Seasonal Crime count variance: ${JSON.stringify(metricsSummary.seasonalCounts)}
- Severity breakdown: ${JSON.stringify(metricsSummary.severityCounts)}

Generate a highly structured crime intelligence report for law enforcement and city planners. Include the following sections and keep it direct, analytical and formal:
1. EXECUTIVE PATTERN INTERPRETATION (Summarize which categories pose immediate risks, and discuss seasonal fluctuations like summer assault hikes).
2. SPATIAL GEOSPATIAL ANOMALIES (Highlight specific anomalies that indicate emerging criminal hubs).
3. TARGETED CITY PATROL RECOMMENDATIONS (Actionable strategies with dynamic patrol splits for high-severity locations).
4. CITIZEN SAFETY INSTRUCTIONS (A bulleted checklist of direct crime avoidance precautions).`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an objective crime intelligence chatbot for municipalities. Provide data-focused analysis.",
          temperature: 0.1
        }
      });

      res.json({ report: response.text });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to contact Gemini engine. Ensure GEMINI_API_KEY is configured." });
    }
  });

  // API 9: Chat API
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { messages } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Missing conversation messages" });
      }

      const ai = getGeminiClient();
      const df = new DataFrame(clientCrimeDataset);
      const summary = df.describe();

      const lastMsg = messages[messages.length - 1]?.content;

      // Construct recent chat context
      const chatContext = messages.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join("\n");

      const systemInstruction = `You are a municipal safety advisor. Provide intelligence on Metroville's safety records:
- Metrics: ${summary.totalCount} total cases.
- Major categories: ${JSON.stringify(summary.typeDistribution.slice(0, 3))}
- Active hotspots: District A - Downtown (~37.785, -122.405), District D - Industrial (~37.735, -122.410)

Answer user queries analytically. Emphasize machine learning models (KNN, Random Forest, ARIMA time series) and data science terminology. Keep answers succinct. Avoid conversational filler.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          { text: "Chat history:\n" + chatContext + "\n\nAssistant reply to last message:" }
        ],
        config: {
          systemInstruction,
          temperature: 0.2
        }
      });

      res.json({ reply: response.text });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to contact Gemini chatbot engine." });
    }
  });

  // Serving Frontend/Vite assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server running on http://localhost:${PORT}`);
  });
}

startServer();
