export interface HouseholdProfile {
  city: string;
  neighborhood?: string;
  householdMembers: string[]; // e.g., ["Infants / Toddlers", "Elderly (65+)", "Asthma / Respiratory Sensitivity", "Pets"]
  householdSize: number;
  commuteModes: string[]; // e.g., ["Petrol/Diesel Car", "Two-Wheeler", "Metro / Public Bus", "Walk / Cycle", "Work from Home"]
  commuteHours: string; // e.g., "8:00 AM - 10:00 AM & 6:00 PM - 8:00 PM"
  indoorSetup: string[]; // e.g., ["Gas Stove (LPG/PNG)", "HEPA Air Purifier", "Leaky / Old Windows", "Cross-Ventilation Balcony", "Solid Fuel / Wood Heating"]
  lifestyleFocus: string; // e.g., "Budget-friendly DIY fixes", "School-going children safety", "Community / RWA coordination"
  customQuestion?: string;
}

export interface HourlyAirPoint {
  time: string; // ISO or HH:00
  hourLabel: string;
  pm25: number;
  pm10: number;
  usAqi: number;
}

export interface AirQualitySnapshot {
  locationName: string;
  country: string;
  latitude: number;
  longitude: number;
  currentUsAqi: number;
  currentPm25: number;
  currentPm10: number;
  currentNo2: number;
  severityLevel: 'Good' | 'Moderate' | 'Sensitive' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous';
  peakSmogWindow: string;
  bestVentilationWindow: string;
  hourlyForecast: HourlyAirPoint[];
  source: 'open-meteo-live' | 'estimated-seasonal';
  fetchedAt: string;
}

export interface ActionRecommendation {
  id: string;
  title: string;
  timingOrLocation: string;
  steps: string[];
  directImpactSummary: string;
  exposureReductionPct: number; // 0-100
  emissionReductionLabel: string;
  effortLevel: 'Zero-Cost' | 'Low-Cost' | 'Medium Effort';
  whyItWorks: string;
}

export interface ImpactMetric {
  label: string;
  value: string;
  explanation: string;
}

export interface AssistantPlanResponse {
  mode: 'gemini-live' | 'smart-contextual-fallback';
  modelUsed: string;
  headline: string;
  riskSummary: string;
  urgencyLevel: 'Low' | 'Elevated' | 'High' | 'Severe';
  dailyScheduleBanner: {
    avoidOutdoors: string;
    safeWindow: string;
    maskAdvisory: string;
  };
  lowEmissionRoutines: ActionRecommendation[];
  indoorAirHacks: ActionRecommendation[];
  sustainableAlternatives: ActionRecommendation[];
  directImpactBreakdown: {
    overallExposureDrop: string;
    communityEmissionNote: string;
    metrics: ImpactMetric[];
  };
  communityShareBrief: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'gemini-live' | 'smart-contextual-fallback';
}
