import type {
  BiodiversityDataPoint,
  GeologicalConcept,
  StratigraphicLayer,
} from '@/types/geology';

export const GEOLOGICAL_CONCEPTS: GeologicalConcept[] = [
  {
    id: 'concept-plate-tectonics',
    title: 'Plate Tectonics & Continental Drift',
    category: 'tectonics',
    summary:
      'Earth’s outer lithosphere is fragmented into rigid tectonic plates moving centimeters per year over convecting mantle rock, repeatedly assembling and rifting supercontinents.',
    mechanism:
      'Seafloor spreading at mid-ocean ridges generates new oceanic crust while denser plates subduct at trenches, dragging continents across latitudes and altering ocean currents and global climate.',
    evidenceExamples: [
      'Matching Permian Glossopteris plant fossils across South America, Africa, India, and Antarctica',
      'Symmetric magnetic striping on the Atlantic seafloor',
      'Appalachian and Scottish Caledonide mountain belts sharing identical Paleozoic strata',
    ],
    referenceIds: ['ref-ucmp-geology', 'ref-scotese-paleomap'],
  },
  {
    id: 'concept-fossilization',
    title: 'Taphonomy & Fossilization Processes',
    category: 'fossilization',
    summary:
      'Fossilization is extraordinarily rare, requiring rapid burial away from scavengers and oxygen so mineral-rich groundwater can replace or infill organic tissues.',
    mechanism:
      'Through permineralization, silica, calcite, or iron minerals precipitate inside microscopic bone pores; exceptional anoxic Lagerstätten can even preserve feather impressions, melanosomes, or amber inclusions.',
    evidenceExamples: [
      'Permineralized dinosaur vertebrae in fluvial Morrison sandstones',
      'Fine-grained lithographic limestone preservation in Solnhofen (Archaeopteryx)',
      'Trace fossils (ichnofossils) recording locomotion speed and herding posture',
    ],
    referenceIds: ['ref-nhm-dino', 'ref-smithsonian-deep-time'],
  },
  {
    id: 'concept-sedimentation',
    title: 'Sedimentation & Stratigraphy',
    category: 'sedimentation',
    summary:
      'Successive layers of mud, sand, volcanic ash, and carbonate shell debris accumulate in basins, preserving an ordered chronological archive of ancient environments.',
    mechanism:
      'Under the Principle of Superposition, undisturbed lower strata predate upper strata; radiometric U-Pb or Ar-Ar dating of interbedded volcanic ash tuffs anchors absolute numerical ages.',
    evidenceExamples: [
      'Worldwide iridium-rich clay boundary layer marking the K–Pg impact at 66.0 Ma',
      'Cross-bedded Permian dune sandstones vs. Carboniferous coal cyclothems',
    ],
    referenceIds: ['ref-ics-chart', 'ref-ucmp-geology'],
  },
  {
    id: 'concept-volcanism-climate',
    title: 'Large Igneous Provinces & Deep-Time Climate',
    category: 'climate',
    summary:
      'Massive flood basalt eruptions and long-term tectonic weathering shift atmospheric greenhouse gases, ocean chemistry, and sea levels over thousands to millions of years.',
    mechanism:
      'Rapid volcanic degassing of CO₂ and SO₂ triggers severe warming and ocean acidification (e.g., Siberian Traps, CAMP), whereas mountain uplift enhances silicate weathering that draws down CO₂.',
    evidenceExamples: [
      'Siberian Traps basalt flows synchronized with the Permian–Triassic crisis',
      'Late Ordovician glacial dropstones in North African strata',
    ],
    referenceIds: ['ref-smithsonian-deep-time', 'ref-alroy-biodiversity'],
  },
  {
    id: 'concept-evolution-radiation',
    title: 'Adaptive Radiation After Mass Extinction',
    category: 'evolution',
    summary:
      'When mass extinctions vacate dominant ecological roles, surviving lineages diversify rapidly into new morphologies, diets, and habitats.',
    mechanism:
      'Ecological release reduces competitive exclusion; survivors with generalized traits or physiological resilience (such as small burrowing mammals after 66 Ma) radiate across newly open niches.',
    evidenceExamples: [
      'Early Jurassic expansion of dinosaurs following the Triassic–Jurassic pseudosuchian collapse',
      'Paleocene–Eocene mammal diversification after non-avian dinosaur extinction',
    ],
    referenceIds: ['ref-alroy-biodiversity', 'ref-schulte-kpg'],
  },
];

export const STRATIGRAPHIC_COLUMN: StratigraphicLayer[] = [
  {
    id: 'strata-pleistocene',
    name: 'Glacial Loess & Fluvial Gravels',
    periodId: 'quaternary',
    rockType: 'Unconsolidated silt, loess & gravel',
    depthLabel: '0 – 15 m',
    colorHex: '#B8B09C',
    environmentType: 'Cold Mammoth Steppe & Floodplain',
    keyFossils: ['Mammuthus primigenius molars', 'Smilodon remains'],
    notes: 'Preserves Pleistocene ice-age megafauna alongside pollen records of glacial cycles.',
  },
  {
    id: 'strata-hell-creek',
    name: 'Hell Creek Sandstone & K–Pg Boundary Clay',
    periodId: 'cretaceous',
    rockType: 'Fluvial mudstone, sandstone & iridium-rich claystone',
    depthLabel: '15 – 110 m',
    colorHex: '#7B745F',
    environmentType: 'Subtropical Coastal Floodplain',
    keyFossils: ['Tyrannosaurus rex teeth', 'Triceratops horns', 'Angiosperm leaf impressions'],
    notes: 'Capped by the thin ~2 cm K–Pg boundary clay marking the 66.0 Ma Chicxulub impact.',
  },
  {
    id: 'strata-morrison',
    name: 'Morrison Mudstone & Channel Sandstone',
    periodId: 'jurassic',
    rockType: 'Variegated mudstone, siltstone & volcanic ash tuffs',
    depthLabel: '110 – 260 m',
    colorHex: '#6F5B68',
    environmentType: 'Seasonally Dry Alluvial Plain & River Galleries',
    keyFossils: ['Brachiosaurus vertebrae', 'Allosaurus skull', 'Stegosaurus dermal plates'],
    notes: 'Radiometric U-Pb dating of bentonitic volcanic ash layers constrains ages to ~156–147 Ma.',
  },
  {
    id: 'strata-red-beds',
    name: 'Permian Red Beds & Evaporites',
    periodId: 'permian',
    rockType: 'Hematite-stained siltstone & dolomite',
    depthLabel: '260 – 410 m',
    colorHex: '#8E4937',
    environmentType: 'Arid Pangaean Floodplain & Playa Lakes',
    keyFossils: ['Dimetrodon neural spines', 'Diplocaulus skulls'],
    notes: 'Oxidized iron minerals reflect seasonal dry continental interiors.',
  },
  {
    id: 'strata-devonian-shale',
    name: 'Late Devonian Black Marine Shale',
    periodId: 'devonian',
    rockType: 'Organic-rich anoxic black shale & limestone',
    depthLabel: '410 – 580 m',
    colorHex: '#333942',
    environmentType: 'Stratified Epicontinental Marine Basin',
    keyFossils: ['Dunkleosteus armor plates', 'Goniatite ammonoids'],
    notes: 'Dark anoxic mudstones preserved articulated armored fish skulls in carbonate concretions.',
  },
  {
    id: 'strata-cambrian-shale',
    name: 'Middle Cambrian Silty Mudstone',
    periodId: 'cambrian',
    rockType: 'Fine laminated calcareous mudstone',
    depthLabel: '580 – 760 m',
    colorHex: '#43534C',
    environmentType: 'Deep Marine Shelf Edge',
    keyFossils: ['Anomalocaris frontal appendages', 'Trilobite carapaces'],
    notes: 'Rapid submarine mudflows buried soft-bodied animals in low-oxygen sediments.',
  },
];

/**
 * Relative Phanerozoic marine family-level diversity curve adapted from
 * Sepkoski (2002) and Alroy et al. (2008, Science) trends for educational visualization.
 */
export const PHANEROZOIC_BIODIVERSITY_CURVE: BiodiversityDataPoint[] = [
  { ageMa: 530, periodId: 'cambrian', relativeMarineFamilies: 180 },
  { ageMa: 495, periodId: 'cambrian', relativeMarineFamilies: 240 },
  { ageMa: 460, periodId: 'ordovician', relativeMarineFamilies: 450 },
  { ageMa: 444, periodId: 'ordovician', relativeMarineFamilies: 330, eventLabel: 'End-Ordovician' },
  { ageMa: 430, periodId: 'silurian', relativeMarineFamilies: 410 },
  { ageMa: 385, periodId: 'devonian', relativeMarineFamilies: 490 },
  { ageMa: 365, periodId: 'devonian', relativeMarineFamilies: 360, eventLabel: 'Late Devonian' },
  { ageMa: 325, periodId: 'carboniferous', relativeMarineFamilies: 440 },
  { ageMa: 270, periodId: 'permian', relativeMarineFamilies: 480 },
  { ageMa: 252, periodId: 'permian', relativeMarineFamilies: 195, eventLabel: 'Permian–Triassic' },
  { ageMa: 220, periodId: 'triassic', relativeMarineFamilies: 380 },
  { ageMa: 201, periodId: 'triassic', relativeMarineFamilies: 280, eventLabel: 'Triassic–Jurassic' },
  { ageMa: 160, periodId: 'jurassic', relativeMarineFamilies: 520 },
  { ageMa: 90, periodId: 'cretaceous', relativeMarineFamilies: 680 },
  { ageMa: 66, periodId: 'cretaceous', relativeMarineFamilies: 490, eventLabel: 'K–Pg Impact' },
  { ageMa: 35, periodId: 'paleogene', relativeMarineFamilies: 690 },
  { ageMa: 10, periodId: 'neogene', relativeMarineFamilies: 810 },
  { ageMa: 0, periodId: 'quaternary', relativeMarineFamilies: 840 },
];
