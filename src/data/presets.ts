import type { HouseholdProfile } from '../types';

export const HOUSEHOLD_MEMBER_OPTIONS = [
  'Infants / Toddlers',
  'School-Age Kids',
  'Elderly (65+)',
  'Asthma / Respiratory Sensitivity',
  'Pets (Dogs / Cats)',
  'Expectant Mother',
];

export const COMMUTE_MODE_OPTIONS = [
  'Petrol / Diesel Car',
  'Two-Wheeler / Scooter',
  'Metro / Public Bus',
  'Walk / Cycle',
  'School Bus / Carpool',
  'Work from Home',
];

export const INDOOR_SETUP_OPTIONS = [
  'Gas Stove (LPG / PNG)',
  'Induction / Electric Cooking',
  'HEPA Air Purifier',
  'Leaky / Old Windows',
  'Cross-Ventilation Balcony',
  'Wood / Coal / Solid Fuel Heating',
];

export interface ScenarioPreset {
  id: string;
  label: string;
  badge: string;
  profile: HouseholdProfile;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'delhi-family',
    label: 'Delhi Young Family',
    badge: 'Kids + Car + Gas Stove',
    profile: {
      city: 'New Delhi',
      neighborhood: 'Dwarka Sector 12',
      householdMembers: ['Infants / Toddlers', 'Elderly (65+)'],
      householdSize: 5,
      commuteModes: ['Petrol / Diesel Car', 'School Bus / Carpool'],
      commuteHours: '7:45 AM – 9:30 AM & 5:30 PM – 7:30 PM',
      indoorSetup: ['Gas Stove (LPG / PNG)', 'Leaky / Old Windows'],
      lifestyleFocus: 'Protecting toddler & grandparents on a practical budget',
      customQuestion: 'Should my parents do their morning walk at 6:30 AM or shift to afternoon?',
    },
  },
  {
    id: 'lahore-multigen',
    label: 'Lahore Multi-Gen',
    badge: 'Asthma + Two-Wheeler',
    profile: {
      city: 'Lahore',
      neighborhood: 'Gulberg III',
      householdMembers: ['Asthma / Respiratory Sensitivity', 'Elderly (65+)', 'School-Age Kids'],
      householdSize: 6,
      commuteModes: ['Two-Wheeler / Scooter', 'Metro / Public Bus'],
      commuteHours: '8:00 AM – 10:00 AM & 6:00 PM – 8:00 PM',
      indoorSetup: ['Gas Stove (LPG / PNG)', 'Cross-Ventilation Balcony'],
      lifestyleFocus: 'Zero/low-cost indoor relief & safer two-wheeler commute',
      customQuestion: 'How can we keep our home safe without buying 3 expensive air purifiers?',
    },
  },
  {
    id: 'mumbai-wfh',
    label: 'Mumbai WFH + Pet',
    badge: 'Pet + HEPA + Metro',
    profile: {
      city: 'Mumbai',
      neighborhood: 'Bandra West',
      householdMembers: ['Pets (Dogs / Cats)'],
      householdSize: 2,
      commuteModes: ['Work from Home', 'Metro / Public Bus', 'Walk / Cycle'],
      commuteHours: '9:30 AM – 10:30 AM & 7:00 PM – 8:00 PM',
      indoorSetup: ['Induction / Electric Cooking', 'HEPA Air Purifier', 'Cross-Ventilation Balcony'],
      lifestyleFocus: 'Sustainable community swaps & dog-walk timing',
      customQuestion: 'When is the safest time to walk my dog and open balcony doors?',
    },
  },
  {
    id: 'london-commuter',
    label: 'London Winter Commuter',
    badge: 'Kids + Walk/Rail',
    profile: {
      city: 'London',
      neighborhood: 'Camden',
      householdMembers: ['School-Age Kids', 'Asthma / Respiratory Sensitivity'],
      householdSize: 4,
      commuteModes: ['Metro / Public Bus', 'Walk / Cycle'],
      commuteHours: '8:00 AM – 9:00 AM & 4:30 PM – 6:00 PM',
      indoorSetup: ['Gas Stove (LPG / PNG)', 'Leaky / Old Windows'],
      lifestyleFocus: 'Reducing indoor NO2 from gas cooking & roadside PM2.5',
      customQuestion: 'How much does a gas stove worsen winter indoor air quality?',
    },
  },
];
