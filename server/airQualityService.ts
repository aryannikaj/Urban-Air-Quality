import type { AirQualitySnapshot, HourlyAirPoint } from '../src/types';

function classifyUsAqi(aqi: number): AirQualitySnapshot['severityLevel'] {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Sensitive';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

function formatHourLabel(isoTime: string): string {
  const parts = isoTime.split('T');
  if (parts.length < 2) return isoTime;
  const hour = Number.parseInt(parts[1].slice(0, 2), 10);
  if (Number.isNaN(hour)) return parts[1].slice(0, 5);
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${period}`;
}

function computeWindows(hourly: HourlyAirPoint[]): {
  peakSmogWindow: string;
  bestVentilationWindow: string;
} {
  if (hourly.length < 3) {
    return {
      peakSmogWindow: '7:00 AM – 10:00 AM & 7:00 PM – 11:00 PM',
      bestVentilationWindow: '1:00 PM – 4:00 PM',
    };
  }

  let worstStartIdx = 0;
  let worstAvg = -1;
  for (let i = 0; i <= hourly.length - 3; i++) {
    const avg = (hourly[i].pm25 + hourly[i + 1].pm25 + hourly[i + 2].pm25) / 3;
    if (avg > worstAvg) {
      worstAvg = avg;
      worstStartIdx = i;
    }
  }

  // Prefer daytime ventilation window (09:00–17:00) if available, otherwise lowest overall 2h window
  let bestStartIdx = 0;
  let bestAvg = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= hourly.length - 2; i++) {
    const hourNum = Number.parseInt(hourly[i].time.split('T')[1]?.slice(0, 2) ?? '12', 10);
    const isDaytime = hourNum >= 9 && hourNum <= 17;
    const avg = (hourly[i].pm25 + hourly[i + 1].pm25) / 2;
    const weighted = isDaytime ? avg : avg + 25;
    if (weighted < bestAvg) {
      bestAvg = weighted;
      bestStartIdx = i;
    }
  }

  const peakEndIdx = Math.min(worstStartIdx + 2, hourly.length - 1);
  const ventEndIdx = Math.min(bestStartIdx + 1, hourly.length - 1);

  return {
    peakSmogWindow: `${hourly[worstStartIdx].hourLabel} – ${hourly[peakEndIdx].hourLabel}`,
    bestVentilationWindow: `${hourly[bestStartIdx].hourLabel} – ${hourly[ventEndIdx].hourLabel}`,
  };
}

function buildEstimatedFallback(city: string): AirQualitySnapshot {
  const lower = city.toLowerCase();
  let basePm25 = 115;
  let baseAqi = 185;
  let country = 'Urban Metro';

  if (lower.includes('delhi') || lower.includes('noida') || lower.includes('gurugram') || lower.includes('ghaziabad')) {
    basePm25 = 218;
    baseAqi = 286;
    country = 'India';
  } else if (lower.includes('lahore') || lower.includes('karachi')) {
    basePm25 = 240;
    baseAqi = 308;
    country = 'Pakistan';
  } else if (lower.includes('mumbai') || lower.includes('kolkata') || lower.includes('bengaluru')) {
    basePm25 = 98;
    baseAqi = 172;
    country = 'India';
  } else if (lower.includes('beijing') || lower.includes('shanghai')) {
    basePm25 = 132;
    baseAqi = 192;
    country = 'China';
  } else if (lower.includes('london') || lower.includes('paris')) {
    basePm25 = 42;
    baseAqi = 116;
    country = 'Europe';
  } else if (lower.includes('los angeles') || lower.includes('salt lake')) {
    basePm25 = 58;
    baseAqi = 152;
    country = 'United States';
  }

  // Typical winter inversion curve: high morning + evening, dip in afternoon
  const curveFactors = [
    1.15, 1.1, 1.05, 1.0, 1.02, 1.08, 1.18, 1.28, 1.32, 1.2, 0.96, 0.78,
    0.66, 0.62, 0.64, 0.7, 0.82, 0.98, 1.16, 1.28, 1.34, 1.3, 1.24, 1.18,
  ];

  const today = new Date().toISOString().slice(0, 10);
  const hourlyForecast: HourlyAirPoint[] = curveFactors.map((factor, hr) => {
    const hh = String(hr).padStart(2, '0');
    const time = `${today}T${hh}:00`;
    const pm25 = Math.round(basePm25 * factor);
    const pm10 = Math.round(pm25 * 1.48);
    const usAqi = Math.min(450, Math.round(baseAqi * (0.65 + 0.35 * factor)));
    return {
      time,
      hourLabel: formatHourLabel(time),
      pm25,
      pm10,
      usAqi,
    };
  });

  const { peakSmogWindow, bestVentilationWindow } = computeWindows(hourlyForecast);

  return {
    locationName: city.trim() || 'New Delhi',
    country,
    latitude: 28.6139,
    longitude: 77.209,
    currentUsAqi: baseAqi,
    currentPm25: basePm25,
    currentPm10: Math.round(basePm25 * 1.45),
    currentNo2: Math.round(basePm25 * 0.42),
    severityLevel: classifyUsAqi(baseAqi),
    peakSmogWindow,
    bestVentilationWindow,
    hourlyForecast,
    source: 'estimated-seasonal',
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchAirQualityForCity(city: string): Promise<AirQualitySnapshot> {
  const queryCity = city.trim() || 'New Delhi';

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(queryCity)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(6000) });
    if (!geoRes.ok) {
      throw new Error(`Geocoding failed (${geoRes.status})`);
    }

    const geoData = (await geoRes.json()) as {
      results?: Array<{
        name: string;
        country?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
      }>;
    };

    const place = geoData.results?.[0];
    if (!place) {
      return buildEstimatedFallback(queryCity);
    }

    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.latitude}&longitude=${place.longitude}&current=us_aqi,pm10,pm2_5,nitrogen_dioxide&hourly=pm10,pm2_5,us_aqi&forecast_days=1&timezone=auto`;
    const aqRes = await fetch(aqUrl, { signal: AbortSignal.timeout(6000) });
    if (!aqRes.ok) {
      throw new Error(`Air quality API failed (${aqRes.status})`);
    }

    const aqData = (await aqRes.json()) as {
      current?: {
        us_aqi?: number;
        pm10?: number;
        pm2_5?: number;
        nitrogen_dioxide?: number;
      };
      hourly?: {
        time?: string[];
        pm2_5?: number[];
        pm10?: number[];
        us_aqi?: number[];
      };
    };

    const times = aqData.hourly?.time ?? [];
    const pm25Arr = aqData.hourly?.pm2_5 ?? [];
    const pm10Arr = aqData.hourly?.pm10 ?? [];
    const aqiArr = aqData.hourly?.us_aqi ?? [];

    const hourlyForecast: HourlyAirPoint[] = times.slice(0, 24).map((t, idx) => ({
      time: t,
      hourLabel: formatHourLabel(t),
      pm25: Math.round((pm25Arr[idx] ?? 0) * 10) / 10,
      pm10: Math.round((pm10Arr[idx] ?? 0) * 10) / 10,
      usAqi: Math.round(aqiArr[idx] ?? 0),
    }));

    const currentUsAqi = Math.round(aqData.current?.us_aqi ?? hourlyForecast[12]?.usAqi ?? 80);
    const currentPm25 = Math.round((aqData.current?.pm2_5 ?? hourlyForecast[12]?.pm25 ?? 25) * 10) / 10;
    const currentPm10 = Math.round((aqData.current?.pm10 ?? hourlyForecast[12]?.pm10 ?? 45) * 10) / 10;
    const currentNo2 = Math.round((aqData.current?.nitrogen_dioxide ?? 22) * 10) / 10;

    const { peakSmogWindow, bestVentilationWindow } = computeWindows(hourlyForecast);

    const locationLabel = place.admin1 && place.admin1 !== place.name
      ? `${place.name}, ${place.admin1}`
      : place.name;

    return {
      locationName: locationLabel,
      country: place.country ?? '',
      latitude: place.latitude,
      longitude: place.longitude,
      currentUsAqi,
      currentPm25,
      currentPm10,
      currentNo2,
      severityLevel: classifyUsAqi(currentUsAqi),
      peakSmogWindow,
      bestVentilationWindow,
      hourlyForecast,
      source: 'open-meteo-live',
      fetchedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('[airQualityService] Falling back to seasonal estimate:', err);
    return buildEstimatedFallback(queryCity);
  }
}
