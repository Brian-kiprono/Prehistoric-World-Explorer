import type { PaleogeographySnapshot, PeriodId } from '@/types/geology';

/**
 * Simplified educational paleogeographic reconstructions modeled after Scotese PALEOMAP
 * and UCMP continental drift syntheses. Coordinates are normalized [0..1000, 0..500]
 * in an equirectangular map frame and explicitly labeled as simplified educational reconstructions.
 */
export const PALEOGEOGRAPHY_SNAPSHOTS: PaleogeographySnapshot[] = [
  {
    periodId: 'cambrian',
    title: 'Early Paleozoic — Gondwana & Dispersed Northern Terranes (~510 Ma)',
    ageMa: 510,
    reconstructionNote:
      'Simplified educational reconstruction. Vast Gondwana occupied southern latitudes while Laurentia, Baltica, and Siberia sat near the equator separated by the Iapetus Ocean.',
    continents: [
      {
        id: 'laurentia-cam',
        name: 'Laurentia',
        modernEquivalents: 'Core North America & Greenland',
        polygon: [[140, 210], [270, 195], [305, 255], [240, 305], [150, 285]],
        fillHex: '#6A7B63',
      },
      {
        id: 'baltica-cam',
        name: 'Baltica',
        modernEquivalents: 'Scandinavia & Eastern Europe',
        polygon: [[380, 260], [460, 245], [475, 310], [405, 330]],
        fillHex: '#637568',
      },
      {
        id: 'siberia-cam',
        name: 'Siberia',
        modernEquivalents: 'Central Asian Craton',
        polygon: [[580, 200], [690, 185], [715, 255], [610, 270]],
        fillHex: '#5E7266',
      },
      {
        id: 'gondwana-cam',
        name: 'Gondwana',
        modernEquivalents: 'South America, Africa, India, Antarctica, Australia',
        polygon: [[240, 340], [430, 335], [640, 315], [820, 275], [875, 370], [720, 445], [430, 455], [220, 420]],
        fillHex: '#7A6E56',
      },
    ],
    oceans: [
      { id: 'panthalassa-cam', name: 'Panthalassic Ocean', x: 110, y: 120, description: 'Global super-ocean covering most of the northern hemisphere.' },
      { id: 'iapetus-cam', name: 'Iapetus Ocean', x: 340, y: 270, description: 'Ocean basin separating Laurentia and Baltica.' },
    ],
    fossilRegions: [
      {
        id: 'reg-burgess',
        name: 'Laurentian Western Margin (Burgess Shale Basin)',
        formation: 'Stephen Formation, British Columbia region',
        regionNote: 'Approximate paleocontinental margin; not exact GPS coordinates.',
        x: 165,
        y: 245,
        speciesIds: ['anomalocaris-canadensis'],
        fossilIds: ['fossil-anomalocaris-appendage'],
      },
    ],
    referenceIds: ['ref-scotese-paleomap', 'ref-daley-anomalocaris'],
  },
  {
    periodId: 'devonian',
    title: 'Middle–Late Devonian — Approaching Euramerica & Gondwana (~380 Ma)',
    ageMa: 380,
    reconstructionNote:
      'Simplified educational reconstruction. Laurentia and Baltica had sutured to form Euramerica (Laurussia), separated from southern Gondwana by the closing Rheic Ocean.',
    continents: [
      {
        id: 'euramerica-dev',
        name: 'Euramerica (Laurussia)',
        modernEquivalents: 'North America, Greenland, Northern Europe',
        polygon: [[210, 170], [390, 155], [460, 210], [410, 275], [240, 270], [190, 225]],
        fillHex: '#6D7A58',
      },
      {
        id: 'siberia-dev',
        name: 'Siberia',
        modernEquivalents: 'Central Siberia',
        polygon: [[560, 120], [670, 115], [690, 190], [580, 195]],
        fillHex: '#617056',
      },
      {
        id: 'gondwana-dev',
        name: 'Gondwana',
        modernEquivalents: 'Southern Continents & India',
        polygon: [[260, 315], [510, 295], [750, 305], [810, 405], [620, 455], [320, 445], [240, 390]],
        fillHex: '#846D52',
      },
    ],
    oceans: [
      { id: 'rheic-dev', name: 'Rheic Ocean', x: 375, y: 290, description: 'Narrowing seaway between Euramerica and Gondwana.' },
      { id: 'paleotethys-dev', name: 'Paleo-Tethys Ocean', x: 640, y: 245, description: 'Embayment north of eastern Gondwana.' },
    ],
    fossilRegions: [
      {
        id: 'reg-cleveland',
        name: 'Appalachian Epicontinental Basin',
        formation: 'Cleveland Shale / Catskill Delta region',
        regionNote: 'Approximate Devonian inland sea margin.',
        x: 290,
        y: 235,
        speciesIds: ['dunkleosteus-terrelli'],
        fossilIds: ['fossil-dunkleosteus-jaw'],
      },
    ],
    referenceIds: ['ref-scotese-paleomap', 'ref-anderson-dunkleosteus'],
  },
  {
    periodId: 'permian',
    title: 'Early–Late Permian — Supercontinent Pangaea (~270 Ma)',
    ageMa: 270,
    reconstructionNote:
      'Simplified educational reconstruction. Nearly all continental crust converged into the C-shaped supercontinent Pangaea surrounded by Panthalassa.',
    continents: [
      {
        id: 'pangaea-perm',
        name: 'Pangaea',
        modernEquivalents: 'Unified Americas, Eurasia, Africa, India, Antarctica, Australia',
        polygon: [
          [260, 100], [520, 95], [710, 145], [680, 220], [540, 230],
          [580, 295], [740, 320], [720, 425], [480, 450], [290, 415],
          [285, 305], [235, 220],
        ],
        fillHex: '#94684B',
      },
    ],
    oceans: [
      { id: 'panthalassa-perm', name: 'Panthalassa Super-Ocean', x: 130, y: 240, description: 'Vast global ocean spanning 70% of Earth’s surface.' },
      { id: 'tethys-perm', name: 'Paleo-Tethys Ocean', x: 660, y: 265, description: 'Warm tropical embayment tucked inside eastern Pangaea.' },
    ],
    fossilRegions: [
      {
        id: 'reg-texas-redbeds',
        name: 'Equatorial Pangaea Red Beds',
        formation: 'Clear Fork & Wichita Groups (Texas/Oklahoma region)',
        regionNote: 'Approximate equatorial floodbasin of western Pangaea.',
        x: 310,
        y: 225,
        speciesIds: ['dimetrodon-limbatus', 'diplocaulus-magnicornis'],
        fossilIds: ['fossil-dimetrodon-sail'],
      },
    ],
    referenceIds: ['ref-scotese-paleomap', 'ref-ucmp-geology'],
  },
  {
    periodId: 'jurassic',
    title: 'Late Jurassic — Laurasia & Gondwana Breakup (~152 Ma)',
    ageMa: 152,
    reconstructionNote:
      'Simplified educational reconstruction. The Central Atlantic began opening between North America and Africa, separating Laurasia from Gondwana.',
    continents: [
      {
        id: 'laurasia-jur',
        name: 'Laurasia (North America & Eurasia)',
        modernEquivalents: 'North America, Europe, Asia',
        polygon: [[155, 115], [340, 105], [440, 145], [640, 110], [820, 140], [790, 230], [560, 215], [410, 200], [250, 225], [165, 195]],
        fillHex: '#59755A',
      },
      {
        id: 'gondwana-jur',
        name: 'Gondwana (Separating)',
        modernEquivalents: 'South America, Africa, India, Madagascar, Antarctica, Australia',
        polygon: [[275, 275], [480, 260], [590, 320], [780, 360], [720, 445], [470, 440], [320, 410], [260, 345]],
        fillHex: '#7D6E4F',
      },
    ],
    oceans: [
      { id: 'tethys-jur', name: 'Tethys Ocean', x: 580, y: 255, description: 'Tropical seaway separating Laurasia and Gondwana.' },
      { id: 'central-atl-jur', name: 'Proto-Central Atlantic', x: 320, y: 245, description: 'Narrow rift ocean opening between North America and Africa.' },
    ],
    fossilRegions: [
      {
        id: 'reg-morrison',
        name: 'Western Interior Floodbasin (Morrison)',
        formation: 'Morrison Formation (Western North America)',
        regionNote: 'Approximate Late Jurassic floodplain basin.',
        x: 205,
        y: 175,
        speciesIds: ['brachiosaurus-altithorax', 'diplodocus-carnegii', 'allosaurus-fragilis', 'stegosaurus-stenops'],
        fossilIds: ['fossil-allosaurus-skull', 'fossil-stegosaurus-plate'],
      },
      {
        id: 'reg-solnhofen',
        name: 'Tethyan Archipelago Lagoons',
        formation: 'Solnhofen Limestone (Bavaria region)',
        regionNote: 'Tropical coral-rimmed lagoon archipelago.',
        x: 465,
        y: 175,
        speciesIds: ['archaeopteryx-lithographica'],
        fossilIds: ['fossil-archaeopteryx-slab'],
      },
    ],
    referenceIds: ['ref-scotese-paleomap', 'ref-nhm-dino'],
  },
  {
    periodId: 'cretaceous',
    title: 'Late Cretaceous — High Sea Levels & Interior Seaways (~72 Ma)',
    ageMa: 72,
    reconstructionNote:
      'Simplified educational reconstruction. High eustatic sea levels flooded continental lowlands, creating the Western Interior Seaway dividing North America into Laramidia and Appalachia.',
    continents: [
      {
        id: 'laramidia',
        name: 'Laramidia & Western North America',
        modernEquivalents: 'Western North America',
        polygon: [[140, 105], [220, 105], [235, 225], [160, 230]],
        fillHex: '#637652',
      },
      {
        id: 'appalachia',
        name: 'Appalachia & Greenland',
        modernEquivalents: 'Eastern North America',
        polygon: [[265, 110], [345, 105], [335, 220], [260, 215]],
        fillHex: '#5B704E',
      },
      {
        id: 'eurasia-cret',
        name: 'Eurasia',
        modernEquivalents: 'Europe & Asia',
        polygon: [[460, 100], [835, 105], [855, 235], [610, 230], [450, 195]],
        fillHex: '#687454',
      },
      {
        id: 'sa-cret',
        name: 'South America',
        modernEquivalents: 'South America',
        polygon: [[250, 275], [345, 285], [330, 415], [265, 425], [240, 340]],
        fillHex: '#7A6D4E',
      },
      {
        id: 'africa-cret',
        name: 'Africa & Madagascar',
        modernEquivalents: 'Africa',
        polygon: [[440, 250], [565, 255], [585, 360], [505, 405], [445, 340]],
        fillHex: '#886E4A',
      },
      {
        id: 'india-cret',
        name: 'Drifting India',
        modernEquivalents: 'Indian Subcontinent',
        polygon: [[635, 305], [690, 315], [670, 375], [625, 355]],
        fillHex: '#7D6A4E',
      },
      {
        id: 'aus-ant-cret',
        name: 'Australia–Antarctica',
        modernEquivalents: 'Antarctica & Australia',
        polygon: [[510, 435], [840, 410], [860, 470], [480, 475]],
        fillHex: '#6E7466',
      },
    ],
    oceans: [
      { id: 'wis-cret', name: 'Western Interior Seaway', x: 247, y: 170, description: 'Warm shallow sea bisecting North America.' },
      { id: 'atlantic-cret', name: 'Widening Atlantic Ocean', x: 390, y: 240, description: 'Expanding ocean separating the Americas from Europe and Africa.' },
    ],
    fossilRegions: [
      {
        id: 'reg-hellcreek',
        name: 'Laramidia Coastal Floodplains',
        formation: 'Hell Creek & Lance Formations (Western North America)',
        regionNote: 'Approximate coastal margin bordering the Western Interior Seaway.',
        x: 205,
        y: 165,
        speciesIds: ['tyrannosaurus-rex', 'triceratops-horridus', 'quetzalcoatlus-northropi'],
        fossilIds: ['fossil-trex-tooth', 'fossil-triceratops-horn', 'fossil-hadrosaur-tracks'],
      },
      {
        id: 'reg-nemegt',
        name: 'Central Asian Arid Basins',
        formation: 'Djadochta & Nemegt Formations (Gobi region)',
        regionNote: 'Approximate inland semi-arid dune & fluvial basin.',
        x: 720,
        y: 165,
        speciesIds: ['velociraptor-mongoliensis'],
        fossilIds: ['fossil-oviraptorid-egg'],
      },
    ],
    referenceIds: ['ref-scotese-paleomap', 'ref-pbdb', 'ref-schulte-kpg'],
  },
  {
    periodId: 'quaternary',
    title: 'Late Pleistocene — Glacial Shelves & Near-Modern Continents (~0.02 Ma)',
    ageMa: 0.02,
    reconstructionNote:
      'Simplified educational reconstruction. Continental positions match modern geography, while ~120 m lower glacial sea levels exposed Beringia and continental shelves.',
    continents: [
      {
        id: 'na-quat',
        name: 'North America (+ Beringia Shelf)',
        modernEquivalents: 'North America',
        polygon: [[120, 80], [340, 75], [310, 210], [220, 250], [135, 195]],
        fillHex: '#6F7B6C',
      },
      {
        id: 'sa-quat',
        name: 'South America',
        modernEquivalents: 'South America',
        polygon: [[240, 260], [345, 285], [320, 430], [260, 440], [235, 330]],
        fillHex: '#5E7559',
      },
      {
        id: 'eurasia-quat',
        name: 'Eurasia',
        modernEquivalents: 'Europe & Asia',
        polygon: [[450, 80], [880, 75], [855, 225], [640, 250], [445, 195]],
        fillHex: '#7A7967',
      },
      {
        id: 'africa-quat',
        name: 'Africa',
        modernEquivalents: 'Africa',
        polygon: [[450, 225], [575, 240], [565, 385], [495, 405], [435, 305]],
        fillHex: '#8C7552',
      },
      {
        id: 'aus-quat',
        name: 'Sahul (Australia–New Guinea)',
        modernEquivalents: 'Australia & New Guinea',
        polygon: [[755, 315], [860, 325], [850, 405], [750, 395]],
        fillHex: '#8E6D4E',
      },
    ],
    oceans: [
      { id: 'pac-quat', name: 'Pacific Ocean', x: 80, y: 260, description: 'Largest modern ocean basin.' },
      { id: 'atl-quat', name: 'Atlantic Ocean', x: 385, y: 220, description: 'Separates the Americas from Europe and Africa.' },
    ],
    fossilRegions: [
      {
        id: 'reg-steppe',
        name: 'Eurasian–Beringian Mammoth Steppe',
        formation: 'Permafrost & Tar Pit Deposits (Siberia / Rancho La Brea)',
        regionNote: 'Approximate Pleistocene glacial steppe distribution.',
        x: 690,
        y: 115,
        speciesIds: ['mammuthus-primigenius', 'smilodon-fatalis'],
        fossilIds: ['fossil-mammoth-molar'],
      },
    ],
    referenceIds: ['ref-scotese-paleomap', 'ref-pbdb'],
  },
];

export function getPaleogeographyForPeriod(periodId: PeriodId): PaleogeographySnapshot {
  const exact = PALEOGEOGRAPHY_SNAPSHOTS.find((s) => s.periodId === periodId);
  if (exact) return exact;
  // Nearest scientifically representative snapshot fallback
  const fallbackMap: Partial<Record<PeriodId, PeriodId>> = {
    hadean: 'cambrian',
    archean: 'cambrian',
    proterozoic: 'cambrian',
    ordovician: 'cambrian',
    silurian: 'devonian',
    carboniferous: 'permian',
    triassic: 'permian',
    paleogene: 'cretaceous',
    neogene: 'quaternary',
  };
  const mappedId = fallbackMap[periodId] ?? 'cretaceous';
  return PALEOGEOGRAPHY_SNAPSHOTS.find((s) => s.periodId === mappedId) ?? PALEOGEOGRAPHY_SNAPSHOTS[0];
}
