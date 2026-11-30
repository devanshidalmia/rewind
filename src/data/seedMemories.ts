import { MemoryItem } from '../types/memory';

function daysAgoIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

export function createSeedMemories(): MemoryItem[] {
  return [
    {
      id: 'mem-seed-1',
      title: 'The Slow Morning Café Rule for Deep Thinking',
      description:
        'A simple habit noticed during a rainy Sunday in Kyoto: leaving the phone in a coat pocket for the first forty minutes with a paper notebook and one warm drink. Without the reflex to look things up immediately, half-formed thoughts have room to connect on their own.',
      category: 'Ideas',
      tags: ['rituals', 'focus', 'notebooks'],
      sourceApp: 'manual',
      source: 'Field note from Kyoto trip',
      isSample: true,
      createdAt: daysAgoIso(640),
      reflections: [
        {
          id: 'ref-seed-1a',
          note: 'Tried this again before Monday morning planning—came up with the cleanest project outline I have written all year.',
          createdAt: daysAgoIso(210),
        },
      ],
      lastRevisitedAt: daysAgoIso(210),
      aiMetadata: { status: 'not_analyzed' },
    },
    {
      id: 'mem-seed-2',
      title: 'Kissa Master & The Discipline of Single-Craft Spaces',
      description:
        'Watched a short documentary about tiny Tokyo jazz kissaten where every detail—speaker placement, roast curve, ceramic cup weight, dim amber lighting—serves one quiet purpose: deep listening. Made me rethink how digital tools could feel less like noisy supermarkets and more like well-kept rooms.',
      category: 'Inspiration',
      tags: ['craft', 'atmosphere', 'design'],
      sourceApp: 'manual',
      source: 'Tokyo Jazz Kissaten Documentary',
      url: 'https://vimeo.com',
      isSample: true,
      createdAt: daysAgoIso(470),
      reflections: [],
      aiMetadata: { status: 'not_analyzed' },
    },
    {
      id: 'mem-seed-3',
      title: 'Evening Walk Along the Embarcadero Fog Line',
      description:
        'The marine layer rolled under the bridge right at sunset, turning the water slate-blue while the ferry terminal lamps flickered on one by one. Ended up talking with Sam for two hours about where we both hoped to be living five years from now.',
      category: 'Moments',
      tags: ['san francisco', 'friendship', 'evening'],
      sourceApp: 'manual',
      source: 'Walk with Sam',
      isSample: true,
      createdAt: daysAgoIso(315),
      reflections: [],
      aiMetadata: { status: 'not_analyzed' },
    },
    {
      id: 'mem-seed-4',
      title: '“How Buildings Learn” by Stewart Brand',
      description:
        'Recommended over dinner as an architecture book, though it is really about anything built to endure. The core idea—that the best structures adapt gracefully over decades because their layers change at different speeds—applies just as much to personal habits and software.',
      category: 'Recommendations',
      tags: ['books', 'architecture', 'systems'],
      sourceApp: 'manual',
      source: 'Recommended by Claire',
      isSample: true,
      createdAt: daysAgoIso(195),
      reflections: [
        {
          id: 'ref-seed-4a',
          note: 'Finally picked up a secondhand hardcover copy. Chapter three on "shearing layers" is worth rereading.',
          createdAt: daysAgoIso(92),
        },
      ],
      lastRevisitedAt: daysAgoIso(92),
      aiMetadata: { status: 'not_analyzed' },
    },
    {
      id: 'mem-seed-5',
      title: 'Monospaced Typewriters & Tactile Friction',
      description:
        'Discovered an archive of 1960s Olivetti Valentine brochures at a neighborhood design bookshop. There is something quietly radical about objects engineered to invite delight without demanding constant attention or maintenance.',
      category: 'Discoveries',
      tags: ['typography', 'industrial design', 'archive'],
      sourceApp: 'manual',
      source: 'William Stout Architectural Books',
      isSample: true,
      createdAt: daysAgoIso(74),
      reflections: [],
      aiMetadata: { status: 'not_analyzed' },
    },
    {
      id: 'mem-seed-6',
      title: 'Seasonal Cooking as an Anchor for Passing Time',
      description:
        'When every vegetable is available all year, months blur together. Buying blood oranges in winter or stone fruit only at the end of summer turns ordinary grocery errands into small markers of where we are in the year.',
      category: 'Ideas',
      tags: ['seasons', 'cooking', 'mindfulness'],
      sourceApp: 'manual',
      source: 'Notes from Alice Waters essay',
      isSample: true,
      createdAt: daysAgoIso(24),
      reflections: [],
      aiMetadata: { status: 'not_analyzed' },
    },
    {
      id: 'mem-seed-7',
      title: 'Listening to Nils Frahm’s “Spaces” in Full',
      description:
        'Put on the entire live album while repotting plants on the balcony. The transition from felt piano into echoing analog synths feels spacious and unhurried—great soundtrack for reading or late-afternoon journaling.',
      category: 'Recommendations',
      tags: ['music', 'ambient', 'listening'],
      sourceApp: 'manual',
      source: 'Nils Frahm — Live Album',
      url: 'https://nilsfrahm.com',
      isSample: true,
      createdAt: daysAgoIso(3),
      reflections: [],
      aiMetadata: { status: 'not_analyzed' },
    },
  ];
}
