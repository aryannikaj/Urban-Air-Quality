import { GoogleGenAI } from '@google/genai';
import type {
  ActionRecommendation,
  AirQualitySnapshot,
  AssistantPlanResponse,
  ChatMessage,
  HouseholdProfile,
} from '../src/types';

function resolveApiKey(userApiKey?: string): string | null {
  const trimmed = userApiKey?.trim();
  if (trimmed) return trimmed;
  const envKey = process.env.GEMINI_API_KEY?.trim();
  return envKey || null;
}

function buildPlanPrompt(profile: HouseholdProfile, air: AirQualitySnapshot): string {
  return `You are VayuMitra AI, an urban winter smog and family environmental health assistant.
Generate a highly specific, practical, empathetic, and scientifically accurate action plan tailored to this exact household and live air-quality context.

LOCATION & LIVE AIR QUALITY:
- City / Area: ${profile.city}${profile.neighborhood ? ` (${profile.neighborhood})` : ''} — resolved to ${air.locationName}, ${air.country}
- Current US AQI: ${air.currentUsAqi} (${air.severityLevel})
- PM2.5: ${air.currentPm25} µg/m³ | PM10: ${air.currentPm10} µg/m³ | NO2: ${air.currentNo2} µg/m³
- Peak Smog Window Today: ${air.peakSmogWindow}
- Best Brief Ventilation Window Today: ${air.bestVentilationWindow}

HOUSEHOLD PROFILE:
- Household size: ${profile.householdSize} people
- Vulnerable / member groups: ${profile.householdMembers.join(', ') || 'General adult household'}
- Daily commute / travel: ${profile.commuteModes.join(', ') || 'Mixed local travel'}
- Typical travel hours: ${profile.commuteHours || 'Morning & evening rush hours'}
- Indoor home setup: ${profile.indoorSetup.join(', ') || 'Standard apartment'}
- Priority / focus: ${profile.lifestyleFocus || 'Practical daily protection & emission reduction'}
${profile.customQuestion ? `- Specific user question to address directly: "${profile.customQuestion}"` : ''}

REQUIREMENTS:
Return ONLY valid JSON matching this exact TypeScript schema (no markdown fences, no commentary):
{
  "headline": "Short punchy title referencing the city and household setup",
  "riskSummary": "2-3 sentence summary explaining today's risk specifically for their household members and indoor/commute conditions",
  "urgencyLevel": "Low" | "Elevated" | "High" | "Severe",
  "dailyScheduleBanner": {
    "avoidOutdoors": "Specific hours/activities to avoid",
    "safeWindow": "Specific safe ventilation / low-smog window",
    "maskAdvisory": "Specific mask guidance (e.g., N95/KF94 fit for kids/elderly/commuters)"
  },
  "lowEmissionRoutines": [
    {
      "id": "r1",
      "title": "Actionable routine title",
      "timingOrLocation": "When/where to apply",
      "steps": ["Step 1", "Step 2"],
      "directImpactSummary": "Concrete reduction in personal exposure and local emissions",
      "exposureReductionPct": 25,
      "emissionReductionLabel": "e.g. -1.8 kg CO2 & -45% roadside NO2",
      "effortLevel": "Zero-Cost" | "Low-Cost" | "Medium Effort",
      "whyItWorks": "Clear atmospheric/health mechanism"
    }
  ],
  "indoorAirHacks": [ /* 3 items tailored to their exact indoor setup */ ],
  "sustainableAlternatives": [ /* 3 items tailored to their commute/cooking/community */ ],
  "directImpactBreakdown": {
    "overallExposureDrop": "e.g. 48% – 62% lower daily PM2.5 inhalation",
    "communityEmissionNote": "How scaling these choices across their neighborhood/RWA lowers winter smog buildup",
    "metrics": [
      { "label": "Indoor PM2.5 Drop", "value": "~55%", "explanation": "Why this happens based on their indoor hacks" },
      { "label": "Commute Exposure Cut", "value": "~40%", "explanation": "Why timing/mode shift reduces peak dose" },
      { "label": "Weekly Emissions Saved", "value": "~11 kg CO2", "explanation": "Direct fuel/combustion savings" }
    ]
  },
  "communityShareBrief": "A concise 4-5 line WhatsApp/community-group-ready alert with today's AQI, safe window, and 2 shared neighborhood actions."
}
Include exactly 3 items in lowEmissionRoutines, 3 in indoorAirHacks, and 3 in sustainableAlternatives.`;
}

function buildContextualFallbackPlan(
  profile: HouseholdProfile,
  air: AirQualitySnapshot
): AssistantPlanResponse {
  const members = profile.householdMembers;
  const commute = profile.commuteModes;
  const indoor = profile.indoorSetup;
  const hasKids = members.some((m) => m.toLowerCase().includes('kid') || m.toLowerCase().includes('infant') || m.toLowerCase().includes('child'));
  const hasElderly = members.some((m) => m.toLowerCase().includes('elder') || m.toLowerCase().includes('senior'));
  const hasAsthma = members.some((m) => m.toLowerCase().includes('asthma') || m.toLowerCase().includes('respirat'));
  const hasPets = members.some((m) => m.toLowerCase().includes('pet'));

  const usesCar = commute.some((c) => c.toLowerCase().includes('car'));
  const usesTwoWheeler = commute.some((c) => c.toLowerCase().includes('two-wheeler') || c.toLowerCase().includes('bike') || c.toLowerCase().includes('scooter'));
  const usesTransit = commute.some((c) => c.toLowerCase().includes('metro') || c.toLowerCase().includes('bus'));
  const worksFromHome = commute.some((c) => c.toLowerCase().includes('work from home') || c.toLowerCase().includes('wfh'));

  const hasGasStove = indoor.some((i) => i.toLowerCase().includes('gas'));
  const hasSolidFuel = indoor.some((i) => i.toLowerCase().includes('wood') || i.toLowerCase().includes('coal') || i.toLowerCase().includes('solid'));
  const hasPurifier = indoor.some((i) => i.toLowerCase().includes('purifier'));
  const hasLeakyWindows = indoor.some((i) => i.toLowerCase().includes('leaky') || i.toLowerCase().includes('old window'));

  const isSevere = air.currentUsAqi >= 201;
  const isHigh = air.currentUsAqi >= 151;
  const urgencyLevel: AssistantPlanResponse['urgencyLevel'] =
    air.currentUsAqi > 250 ? 'Severe' : isHigh ? 'High' : air.currentUsAqi > 100 ? 'Elevated' : 'Low';

  const sensitiveGroupText = [
    hasKids ? 'children' : '',
    hasElderly ? 'elderly family members' : '',
    hasAsthma ? 'anyone with asthma/respiratory sensitivity' : '',
    hasPets ? 'pets' : '',
  ]
    .filter(Boolean)
    .join(', ') || `your ${profile.householdSize}-person household`;

  const routines: ActionRecommendation[] = [
    {
      id: 'routine-1',
      title: `Shift Outdoor Errands & Walks to ${air.bestVentilationWindow}`,
      timingOrLocation: `Avoid ${air.peakSmogWindow}`,
      steps: [
        `Reschedule grocery runs, dog walks, or park time out of the inversion peak (${air.peakSmogWindow}) into the afternoon mixing window (${air.bestVentilationWindow}).`,
        hasKids
          ? 'Keep morning school-bus waiting indoors or in a covered lobby until 3 minutes before pickup.'
          : 'Replace early-morning outdoor exercise with indoor stretching or post-1 PM light movement.',
      ],
      directImpactSummary: 'Cuts acute inhaled PM2.5 dose during thermal inversion by up to 42%.',
      exposureReductionPct: 42,
      emissionReductionLabel: 'Zero extra trips · -38% peak dose',
      effortLevel: 'Zero-Cost',
      whyItWorks:
        'Cold winter ground inversions trap tailpipe and biomass smoke near street level after sunset and before mid-morning sun breaks the boundary layer.',
    },
    {
      id: 'routine-2',
      title: usesCar
        ? 'Trip-Chain Errands & Enforce Cabin Recirculation Mode'
        : usesTwoWheeler
          ? 'Avoid Arterial Bottlenecks & Upgrade Two-Wheeler Mask Seal'
          : 'Pre-Plan Off-Peak Transit & Last-Mile Shade Routes',
      timingOrLocation: profile.commuteHours || 'Morning & evening commute windows',
      steps: usesCar
        ? [
            'Combine school, grocery, and office stops into one cold-start loop—catalytic converters emit most pollutants in the first 3 minutes.',
            'Switch car AC to Recirculate (not fresh air) on congested roads so cabin PM2.5 drops by 50–70%.',
          ]
        : usesTwoWheeler
          ? [
              'Use side streets 150m away from heavy-diesel corridors; PM2.5 drops sharply off main roads.',
              'Wear a snug-fit N95/KN95 under a full-face visor helmet—cloth scarves block <15% of PM2.5.',
            ]
          : [
              'Choose underground/elevated metro over open-road intersections during peak traffic.',
              'Walk via tree-lined internal lanes rather than idling bus bays.',
            ],
      directImpactSummary: usesCar
        ? 'Eliminates cold-start emission spikes and cuts in-cabin particulate buildup.'
        : 'Reduces direct roadside ultrafine particle inhalation by ~35%.',
      exposureReductionPct: 35,
      emissionReductionLabel: usesCar ? '-2.4 kg CO2/day & lower NO2' : '-40% roadside UFP exposure',
      effortLevel: 'Zero-Cost',
      whyItWorks:
        'Roadside ultrafine particles and NO2 concentrate 2x–4x higher within 50 meters of idling traffic queues.',
    },
    {
      id: 'routine-3',
      title: hasPets
        ? 'Wipe Paws & Outer Jackets at the Door + Zero-Idling Rule'
        : 'Create a Clean Entry Airlock & Zero-Idling Drop-off',
      timingOrLocation: 'Front entryway & apartment parking',
      steps: [
        'Leave outdoor shoes and heavy winter coats in a dedicated entryway zone so settled soot is not tracked onto living-room rugs.',
        hasPets
          ? 'Wipe pet paws and fur with a damp microfiber cloth after every outdoor walk to stop resuspended dust indoors.'
          : 'Turn off vehicle engines immediately at school gates or apartment pickups—never idle while waiting.',
      ],
      directImpactSummary: 'Prevents tracked-in heavy metals & PM10 resuspension inside sleeping areas.',
      exposureReductionPct: 22,
      emissionReductionLabel: '-0.6 kg CO2/wait & cleaner floors',
      effortLevel: 'Zero-Cost',
      whyItWorks:
        'Winter smog particulates settle on fabric, hair, and fur, then continuously re-aerosolize indoors every time people walk across carpets or sit on sofas.',
    },
  ];

  const indoorHacks: ActionRecommendation[] = [
    {
      id: 'indoor-1',
      title: hasGasStove || hasSolidFuel
        ? 'Control Indoor Cooking & Heating Peaks (Biggest Hidden Source!)'
        : 'Eliminate Indoor Secondary Smoke & Aerosol Triggers',
      timingOrLocation: 'Kitchen & dining area during meal prep',
      steps: [
        hasSolidFuel
          ? 'Strictly avoid indoor coal, wood, or unvented kerosene heating; switch to sealed oil-filled electric radiators and layer warm woolens.'
          : 'Run the kitchen chimney/exhaust fan 5 minutes before lighting the gas stove and keep it on 10 minutes after cooking.',
        'Use lids on pots and cook on back burners near the exhaust; avoid incense, scented candles, and aerosol sprays on high-AQI days.',
      ],
      directImpactSummary: 'Prevents indoor PM2.5 spikes from reaching 300–600 µg/m³ during frying/heating.',
      exposureReductionPct: 48,
      emissionReductionLabel: 'Cuts indoor NO2 & ultrafine soot by ~55%',
      effortLevel: 'Zero-Cost',
      whyItWorks:
        'Unvented gas combustion and frying in sealed winter rooms often create higher short-term PM2.5 and NO2 indoors than outdoor smog.',
    },
    {
      id: 'indoor-2',
      title: hasPurifier
        ? 'Create a Positive-Pressure "Clean Sleep Sanctuary" with Your Purifier'
        : 'Build a ₹1,800 DIY Corsi-Rosenthal HEPA Box Fan Filter',
      timingOrLocation: hasElderly || hasKids ? 'Kids & seniors bedroom first' : 'Primary bedroom (8 hours overnight)',
      steps: hasPurifier
        ? [
            'Place the purifier in the bedroom with doors closed, 30 cm away from walls/curtains, running on Medium-High 1 hour before bedtime.',
            'Vacuum the pre-filter every 5 days during severe smog weeks so airflow does not drop by 40%.',
          ]
        : [
            'Tape a MERV-13 / True HEPA replacement filter cleanly onto the intake side of a standard 16–20 inch box or pedestal fan.',
            'Run it in a closed bedroom for 60 minutes before sleep to create a clean-air recovery zone for 8 hours every night.',
          ],
      directImpactSummary: 'Delivers 4–5 clean air changes per hour while your family sleeps.',
      exposureReductionPct: 60,
      emissionReductionLabel: 'Low-watt (~45W) · ~60% lower sleep dose',
      effortLevel: hasPurifier ? 'Zero-Cost' : 'Low-Cost',
      whyItWorks:
        'Sleep accounts for a third of your day; dropping bedroom PM2.5 below 25 µg/m³ lets inflamed airways recover overnight.',
    },
    {
      id: 'indoor-3',
      title: hasLeakyWindows
        ? 'Seal Window Gaps with Weatherstripping & Time 15-Min Cross-Ventilation'
        : 'Switch from Dry Brooming to Damp Mopping + Timed Window Flush',
      timingOrLocation: `Flush briefly ONLY during ${air.bestVentilationWindow}`,
      steps: [
        hasLeakyWindows
          ? 'Apply foam weatherstrip tape or rolled damp towels along leaky window sills and under door gaps facing main roads.'
          : 'Open opposite windows for just 15–20 minutes during the afternoon low-smog window to flush CO2 without letting evening smog in.',
        'Replace dry broom sweeping with damp microfiber mopping every morning—dry brooms kick settled PM10 straight into breathing height.',
      ],
      directImpactSummary: 'Cuts outdoor smog infiltration by ~35% and avoids CO2 drowsiness indoors.',
      exposureReductionPct: 35,
      emissionReductionLabel: 'Zero power draw · -35% infiltration',
      effortLevel: 'Low-Cost',
      whyItWorks:
        'Unsealed winter window frames leak outdoor PM2.5 continuously, while sealed rooms trap CO2 unless flushed briefly during peak afternoon mixing.',
    },
  ];

  const alternatives: ActionRecommendation[] = [
    {
      id: 'alt-1',
      title: usesCar || usesTwoWheeler
        ? 'Adopt a 2-Day/Week Neighborhood Carpool or Metro + Feeder Swap'
        : 'Anchor a Car-Free School Walk / Micro-Mobility Cluster',
      timingOrLocation: `${profile.city} daily commute`,
      steps: [
        usesCar
          ? 'Coordinate with 2–3 families in your apartment/street going toward the same school or office hub to cut single-occupant car trips by 60%.'
          : 'Shift short <2 km errands from fuel scooters/autos to walking (with mask on bad days) or shared e-rickshaws/cycles on cleaner afternoons.',
        'Use consolidated weekly grocery deliveries instead of daily last-minute two-wheeler trips.',
      ],
      directImpactSummary: 'Removes tailpipe exhaust directly from your own street and school zone.',
      exposureReductionPct: 28,
      emissionReductionLabel: '-14 kg CO2/week per family',
      effortLevel: 'Low-Cost',
      whyItWorks:
        'Urban transport contributes 25–40% of winter street-level PM2.5 and NO2; neighborhood pooling directly shrinks local cold-start plumes.',
    },
    {
      id: 'alt-2',
      title: 'Transition High-Soot Cooking Tasks to Induction / Electric Pressure Cooker',
      timingOrLocation: 'Daily tea, boiling, slow-simmering & winter heating',
      steps: [
        'Use an electric kettle, induction cooktop, or electric pressure cooker for boiling water, dal, and tea—cutting open-flame indoor NO2 immediately.',
        'Batch-cook winter meals with lids on to reduce total burner runtime by 30%.',
      ],
      directImpactSummary: 'Eliminates indoor nitrogen dioxide & fine combustion aerosol during routine tasks.',
      exposureReductionPct: 30,
      emissionReductionLabel: '-35% indoor combustion NO2',
      effortLevel: 'Medium Effort',
      whyItWorks:
        'Electric induction transfers heat directly to the pot without burning fuel inside your living space, slashing indoor NO2 and ultrafine particles.',
    },
    {
      id: 'alt-3',
      title: 'Replace Leaf/Trash Burning & Chemical Cleaners with Community Compost + Low-VOC Swaps',
      timingOrLocation: 'Apartment block / RWA / household cleaning',
      steps: [
        'Ask your building/RWA security staff to stop burning winter dry leaves or guard-post waste—provide a covered compost bin and warm flasks/jackets instead.',
        'Switch harsh bleach/ammonia floor cleaners and spray fresheners to unscented castile/vinegar mixes so indoor VOCs do not react into secondary aerosols.',
      ],
      directImpactSummary: 'Stops hyper-local toxic smoke plumes right outside ground-floor windows.',
      exposureReductionPct: 32,
      emissionReductionLabel: 'Prevents toxic local biomass smoke',
      effortLevel: 'Low-Cost',
      whyItWorks:
        'Even a single smoldering leaf pile outside an apartment can spike PM2.5 above 500 µg/m³ for nearby flats within minutes.',
    },
  ];

  const customNote = profile.customQuestion?.trim()
    ? ` Direct answer for "${profile.customQuestion.trim()}": Schedule outdoor activity strictly inside ${air.bestVentilationWindow} (or move indoors with filtered air if AQI exceeds 200), and prioritize ${hasAsthma || hasKids ? 'a snug N95/KF94 mask plus bedroom air filtration' : 'recirculated air and wet dust control'}.`
    : '';

  return {
    mode: 'smart-contextual-fallback',
    modelUsed: 'VayuMitra Contextual Engine (Add Gemini API key for live LLM)',
    headline: `${air.locationName} Winter Smog Plan for ${profile.householdSize}-Person Household`,
    riskSummary: `With ${air.locationName} currently at US AQI ${air.currentUsAqi} (${air.severityLevel}, PM2.5: ${air.currentPm25} µg/m³), ${sensitiveGroupText} face elevated respiratory stress during ${air.peakSmogWindow}. Because your routine involves ${commute.join(', ') || 'local travel'} and ${indoor.join(', ') || 'standard indoor conditions'}, combining timed afternoon ventilation with indoor source control delivers the biggest fast protection.${customNote}`,
    urgencyLevel,
    dailyScheduleBanner: {
      avoidOutdoors: `Peak smog trap: ${air.peakSmogWindow} — avoid outdoor cardio & unmasked commutes`,
      safeWindow: `Best brief window: ${air.bestVentilationWindow} — 15 min cross-ventilation & essential errands`,
      maskAdvisory: isSevere || hasAsthma || hasKids
        ? 'Fitted N95 / KF94 masks recommended outdoors for commutes & kids >2 yrs'
        : 'N95 / KN95 recommended on main roads & during morning/evening rush hours',
    },
    lowEmissionRoutines: routines,
    indoorAirHacks: indoorHacks,
    sustainableAlternatives: alternatives,
    directImpactBreakdown: {
      overallExposureDrop: worksFromHome ? '52% – 68% lower daily PM2.5 inhaled' : '44% – 58% lower daily PM2.5 inhaled',
      communityEmissionNote: `If 25 families in ${profile.neighborhood || air.locationName} adopt trip-chaining, zero-idling, and zero leaf-burning together, neighborhood morning street-level PM2.5 and NO2 drop measurably within days.`,
      metrics: [
        {
          label: 'Bedroom & Indoor PM2.5 Cut',
          value: hasPurifier ? '~62%' : '~50%',
          explanation: hasPurifier
            ? 'Closed-door HEPA sleep zone + exhaust-vented cooking keeps indoor air clean overnight.'
            : 'DIY box-fan filter + damp mopping + cooking exhaust stops indoor soot traps.',
        },
        {
          label: 'Commute Peak Dose Drop',
          value: '~38%',
          explanation: `Shifting errands toward ${air.bestVentilationWindow} and cutting roadside idling avoids peak inversion plumes.`,
        },
        {
          label: 'Household Emissions Saved',
          value: usesCar ? '~16 kg CO2/wk' : '~7 kg CO2/wk',
          explanation: 'Trip-chaining, carpooling/transit swaps, and electric kettle/induction cooking reduce tailpipe & NO2 output.',
        },
      ],
    },
    communityShareBrief: `🌫️ ${air.locationName} Air Brief (AQI ${air.currentUsAqi} · ${air.severityLevel})\n⏰ Avoid outdoor exercise: ${air.peakSmogWindow}\n🪟 Best 15-min window to air out homes: ${air.bestVentilationWindow}\n🚗 Shared street action: Zero engine idling at gates + carpool school/office runs + zero dry-leaf burning.\n🏠 Home tip: Damp-mop instead of dry broom & run kitchen exhaust while cooking!`,
  };
}

const DEFAULT_MODEL_CHAIN = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
];

async function generateWithModelFallback(
  apiKey: string,
  contents: string,
  config: { responseMimeType?: string; temperature?: number }
): Promise<{ text: string; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey });
  const preferred = process.env.GEMINI_MODEL?.trim();
  const candidates = preferred
    ? [preferred, ...DEFAULT_MODEL_CHAIN.filter((m) => m !== preferred)]
    : DEFAULT_MODEL_CHAIN;

  let lastError: unknown;
  for (const model of candidates) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents,
          config,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Model ${model} timed out after 15s`)), 15000)
        ),
      ]);
      const text = response.text?.trim();
      if (text) {
        return { text, modelUsed: model };
      }
      lastError = new Error(`Empty response from ${model}`);
    } catch (err) {
      lastError = err;
      console.warn(`[genaiEngine] Model ${model} failed, trying next fallback:`, err instanceof Error ? err.message.slice(0, 120) : err);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Gemini models failed');
}

export async function generateAirActionPlan(
  profile: HouseholdProfile,
  air: AirQualitySnapshot,
  userApiKey?: string
): Promise<AssistantPlanResponse> {
  const apiKey = resolveApiKey(userApiKey);
  if (!apiKey) {
    return buildContextualFallbackPlan(profile, air);
  }

  try {
    const prompt = buildPlanPrompt(profile, air);
    const { text: rawText, modelUsed } = await generateWithModelFallback(apiKey, prompt, {
      responseMimeType: 'application/json',
      temperature: 0.4,
    });

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as Omit<AssistantPlanResponse, 'mode' | 'modelUsed'>;
    return {
      ...parsed,
      mode: 'gemini-live',
      modelUsed,
    };
  } catch (err) {
    console.warn('[genaiEngine] Gemini call failed, using contextual fallback:', err);
    const fallback = buildContextualFallbackPlan(profile, air);
    fallback.modelUsed = `Contextual Fallback (Gemini error: ${err instanceof Error ? err.message.slice(0, 60) : 'unavailable'})`;
    return fallback;
  }
}

export async function generateFollowUpChat(params: {
  profile: HouseholdProfile;
  air: AirQualitySnapshot;
  plan: AssistantPlanResponse;
  history: ChatMessage[];
  question: string;
  userApiKey?: string;
}): Promise<{ reply: string; mode: 'gemini-live' | 'smart-contextual-fallback' }> {
  const { profile, air, plan, history, question, userApiKey } = params;
  const apiKey = resolveApiKey(userApiKey);

  if (apiKey) {
    try {
      const convoContext = history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'VayuMitra'}: ${m.content}`)
        .join('\n');

      const prompt = `You are VayuMitra AI, helping a family in ${air.locationName} (Current US AQI: ${air.currentUsAqi}, PM2.5: ${air.currentPm25} µg/m³, Peak smog: ${air.peakSmogWindow}, Safe window: ${air.bestVentilationWindow}).
Household: ${profile.householdSize} people (${profile.householdMembers.join(', ')}), Commute: ${profile.commuteModes.join(', ')}, Indoor setup: ${profile.indoorSetup.join(', ')}.
Existing plan headline: ${plan.headline}

Recent conversation:
${convoContext}

User question: ${question}

Give a practical, concise, step-by-step response (3-5 bullet points or short paragraphs) that directly answers their question, tailored to their exact household, and explicitly explains the direct health/exposure/emission impact of the recommendation.`;

      const { text } = await generateWithModelFallback(apiKey, prompt, { temperature: 0.5 });
      return { reply: text, mode: 'gemini-live' };
    } catch (err) {
      console.warn('[genaiEngine] Gemini chat failed, using contextual fallback:', err);
    }
  }

  // Smart contextual fallback chat
  const q = question.toLowerCase();
  const hasKids = profile.householdMembers.some((m) => m.toLowerCase().includes('kid') || m.toLowerCase().includes('infant'));
  let reply = '';

  if (q.includes('budget') || q.includes('cheap') || q.includes('diy') || q.includes('cost') || q.includes('purifier')) {
    reply = `For ${air.locationName} (AQI ${air.currentUsAqi}), here is the highest-impact low-budget sequence:\n\n• **₹0 Immediate Win:** Stop dry sweeping (switch to damp mopping), run kitchen exhaust during every stove session, and air out rooms for just 15 minutes during **${air.bestVentilationWindow}**.\n• **~₹1,500–₹2,000 DIY Purifier:** Tape a MERV-13 or HEPA filter panel cleanly onto a standard box/pedestal fan in your primary bedroom. Running it for 1 hour before sleep lowers bedroom PM2.5 by ~50–60% overnight.\n• **Direct Impact:** Protecting your 8-hour sleep window cuts total daily inhaled PM2.5 far more effectively than expensive daytime gadgets.`;
  } else if (q.includes('school') || q.includes('sport') || q.includes('park') || q.includes('play') || q.includes('kid') || q.includes('child')) {
    reply = `With ${air.locationName} at **AQI ${air.currentUsAqi}** (peak smog **${air.peakSmogWindow}**), outdoor vigorous play increases children's breathing rate 3x–5x—meaning they inhale significantly more PM2.5 per kg of body weight.\n\n• **Timing Rule:** Move outdoor play strictly to **${air.bestVentilationWindow}** only if AQI drops below 150; otherwise shift to indoor active games.\n• **School Commute:** Wait indoors until pickup arrives, ensure zero bus/car idling at the gate, and use a snug child-sized KF94/N95 mask on AQI > 150 days.\n• **Direct Impact:** Prevents deep alveolar deposition during developing lung years and cuts acute wheezing triggers by ~45%.`;
  } else if (q.includes('cook') || q.includes('kitchen') || q.includes('window') || q.includes('ventilat')) {
    reply = `For your indoor setup (${profile.indoorSetup.join(', ') || 'standard home'}) during AQI ${air.currentUsAqi}:\n\n• **Ventilation Rule:** Keep windows sealed during **${air.peakSmogWindow}**, and do a quick 15-minute cross-ventilation flush only during **${air.bestVentilationWindow}** so indoor CO2 stays low without inviting peak smog inside.\n• **Cooking Spike Control:** Start exhaust/chimney 5 minutes before cooking, cover pans with lids, and boil water/tea on an electric kettle or induction plate when possible.\n• **Direct Impact:** Prevents indoor PM2.5 and NO2 from spiking 3x above outdoor smog levels inside a closed winter kitchen.`;
  } else {
    reply = `Tailored guidance for your ${profile.householdSize}-person household in **${air.locationName}** (US AQI **${air.currentUsAqi}**, PM2.5 **${air.currentPm25} µg/m³**):\n\n• **Best Timing Today:** Avoid heavy outdoor exposure during **${air.peakSmogWindow}**; group essential errands or brief ventilation into **${air.bestVentilationWindow}**.\n• **Priority Protection:** ${hasKids ? 'Prioritize a clean-air bedroom sanctuary for children overnight and fitted N95/KF94 masks for commutes.' : 'Keep bedroom air filtered overnight and switch vehicle AC to Recirculate on arterial roads.'}\n• **Direct Impact:** Combining timed movement + indoor source control typically lowers your household's 24-hour inhaled PM2.5 dose by **45–60%** while cutting local tailpipe/combustion emissions.`;
  }

  return { reply, mode: 'smart-contextual-fallback' };
}
