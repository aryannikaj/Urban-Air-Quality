# VayuMitra AI — Urban Winter Smog & Family Air Quality Assistant

A GenAI-powered web application built for **Hack2Skill Challenge 6 (Urban Air Quality Assistant)** to help families and communities navigate severe winter smog and urban air pollution with tailored routines, indoor air quality hacks, sustainable alternatives, and quantified direct impact explanations.

## Features

- **Live Atmospheric Data + Hourly Smog Curve**: Uses Open-Meteo Geocoding & Air Quality APIs (zero-key live fetch, with seasonal urban smog fallback) to surface real-time US AQI, PM2.5, PM10, NO₂, **Peak Smog Windows**, and **Best Brief Ventilation Windows**.
- **Context-Aware Household Intake**: Collects city/area, household makeup (infants, kids, elderly, asthma sensitivity, pets), commute patterns, indoor cooking/heating/purifier setup, and custom questions.
- **1-Click Scenario Presets**: Instantly switch between diverse cities & family setups (*Delhi Young Family*, *Lahore Multi-Gen*, *Mumbai WFH + Pet*, *London Winter Commuter*) to see dynamic adaptation in real time.
- **4 Core GenAI Output Pillars**:
  1. **Low-Emission Daily Routines** (peak-avoidance timing, trip-chaining, cabin recirculation)
  2. **Indoor Air Quality Hacks** (cooking exhaust timing, DIY MERV-13/HEPA box-fan filter vs purifier placement, damp mopping)
  3. **Sustainable Alternatives** (neighborhood carpools, induction/kettle swaps, zero leaf-burning RWA actions)
  4. **Direct Impact Breakdown** (personal exposure cut % and weekly CO₂ / NO₂ emission reductions + why each choice works)
- **Interactive Follow-Up Chat & WhatsApp Community Brief**: Ask context-synced follow-up questions and copy a ready-to-share daily air brief for family or apartment groups.
- **Live Gemini Integration (`gemini-3.5-flash` with fallback chain) + Built-In Fallback**: Set `GEMINI_API_KEY` in `.env` or paste your key in the UI's **Add Gemini Key** modal for live Gemini structured JSON generation; works out of the box with the built-in Smart Contextual Engine even without a key.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Optional: Enable Live Gemini GenAI via `.env`

Copy `.env.example` to `.env` and add your key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash
PORT=3000
```

Or click **Add Gemini Key** directly in the top-right header of the web app.

## 2-Minute Demo Video Walkthrough Flow

1. **Show Context Inputs**: Point out the live Open-Meteo AQI & 24-hour smog curve for **New Delhi**, plus household makeup, commute, and indoor setup controls.
2. **Show Dynamic GenAI Output**: Walk through the **Direct Impact Breakdown**, **Low-Emission Daily Routines**, **Indoor Air Hacks**, and **Sustainable Alternatives** with their exposure-drop percentages and "Why it works" explanations.
3. **Demonstrate Real-Time Adaptation**: Click **Lahore Multi-Gen** or **London Winter Commuter** (or change indoor setup / commute) to show AQI, safe ventilation windows, and recommendations adapting immediately.
4. **Show Follow-Up Chat & Community Brief**: Ask a live follow-up question (e.g., *"What is the highest-impact fix under ₹2,000?"*) and click **Copy for WhatsApp / RWA**.
