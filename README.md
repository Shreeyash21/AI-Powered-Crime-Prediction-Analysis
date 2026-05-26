# 🛡️ Aegis: Crime Prediction & Geospatial Analysis System

A highly polished, full-stack geospatial crime analytics and predictive risk modeling platform. Driven by intuitive interactive cartography overlays, scikit-learn classifiers, and AI-enabled incident analysis layers. Created by **NEXVORA**.

---

## 🚀 GitHub Repository Short Description (< 350 characters)
> 🛡️ Aegis: Full-stack geospatial crime analytics & predictive modeling suite. Features interactive street-level heatmap layers, Scikit-Learn classification pipelines, time-series forecasting curves, and a Gemini-powered AI Safety Assistant. Built with React, TypeScript, and Express. © NEXVORA ✨

---

## 🎨 Key System Capabilities

### 🌍 1. Interactive Folium-Style GIS Engine
* **Leaflet & OpenStreetMap**: Fluid, high-performance rendering of the Metroville geographic grid boundaries and sectors.
* **Granular Overlays**: Multi-layer toggles to instantly swap or blend heatmaps, hotspot pinpoints, administrative precinct indicators, and dynamic satellite/police patrol sweeps.
* **Interactive Coordinate Scoring**: Double-click or single-tap anywhere on the map grid to query coordinate-based risks and run instant spatial predictions.

### 🧠 2. Scikit-Learn Machine Learning Pipeline
* **Multi-Variate Classification Models**: Simulated on-the-fly execution of Random Forest classifiers and K-Nearest Neighbors (KNN) algorithms.
* **Interactive Parameters**: Configure training test-splits, learning depth, or random state seeds, and visualize hyperparameter changes with live validation score readouts.

### 📈 3. Time-Series ARIMA Forecasting Console
* **Sequential Trend Analysis**: Visual interactive progression charting 12-month crime rate trajectories.
* **Scenario Projections**: Run seasonal projections or index variance estimations based on municipal density variables.

### 💬 4. AI Intel Assistant & Automated Auditing
* **Gemini LLM Integration**: Tap into server-side model pipelines to instantly query crime hotspots, precinct safety protocols, or general municipal preparedness plans.
* **Auto-Generated Risk Audits**: Instantly convert live geospatial markers into clean, executive-level markdown reports summarizing safety trends.

### 🗄️ 5. Pandas CSV DataFrame Operations
* **Spacial Inject Transactions**: Input fresh coordinate incidents directly into the active matrix to instantly recalculate models and forecasts.
* **Dataset Inspector**: Live interactive spreadsheet emulation showing `df.info()` structures, datatypes, non-null properties, and row counts.

---

## 🛠️ Stack Configuration

* **Frontend**: React 18+, Vite, Tailwind CSS, Lucide icons, Motion/React, Recharts (D3)
* **Backend**: Express Server, Node.js, `@google/genai` (Antigravity Server SDK integration)
* **API Key Infrastructure**: Safe server-side proxy route masking (`/api/*`) for maximum API key security
* **Language Styling**: Strict 100% TypeScript type safety with explicit type definitions

---

## 📋 Quick Start & Installation

### 1. Requirements
Ensure you have Node.js (v18 or higher) and npm installed on your developer machine.

### 2. Configure Environment Variables
Create a `.env` file in the root folder containing your Gemini API credentials:
```env
# Node.js Server Environment Key
GEMINI_API_KEY=your_gemini_api_key_goes_here
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Direct Development Command
Start the dev instance (fully maps both frontend compilation and background Express pipelines on port 3000):
```bash
npm run dev
```

### 5. Production Build & Bundling
Compress, type-strip, and bundle the backend using the high-performance CJS bundler script:
```bash
npm run build
npm start
```

---

## 📁 Source Architecture Highlights
```text
├── server.ts             # Express Server with Vite Middleware & Gemini API
├── src/
│   ├── App.tsx           # Primary layout state containing stats grids & tabs
│   ├── types.ts          # Strongly typed TypeScript interfaces
│   ├── index.css         # Tailwind directives and marquee keyframes
│   └── components/
│       ├── MapView.tsx             # Canvas rendering Leaflet map & click tools
│       ├── MLConsole.tsx           # Scikit-learn parameter dials and metrics
│       ├── ForecastingConsole.tsx  # Interactive time-series coordinate charts
│       ├── AIAssistant.tsx         # Chat interface & Auto-Report Generator
│       └── DataTerminal.tsx        # Pandas DataFrame emulator & event injector
```

---

## ⚖️ License & Copyright
Developed and maintained exclusively under the **NEXVORA** research initiative. All Rights Reserved © 2026.
