import type { MuseumWing } from '@/types/exhibitions';

export const MUSEUM_WINGS: MuseumWing[] = [
  {
    id: 'wing-age-of-earth',
    numberLabel: 'Gallery I',
    title: 'Age of the Earth & Origins of Life',
    subtitle: '4.56 Billion Years of Planetary Evolution',
    description:
      'Traces Earth’s transformation from Hadean crust formation and Archean stromatolites to the Cambrian Explosion of complex marine animal body plans.',
    eraRangeLabel: '4,567 – 485 Ma',
    featuredSpeciesIds: ['anomalocaris-canadensis'],
    featuredFossilIds: ['fossil-anomalocaris-appendage', 'fossil-ammonite-suture'],
    linkedConceptIds: ['concept-plate-tectonics', 'concept-sedimentation'],
    linkedEnvironmentId: 'ancient-ocean',
    curatorialNotes:
      'Exhibition combines radiometric zircon chronology with Burgess Shale-style soft-tissue preservation examples.',
    referenceIds: ['ref-ics-chart', 'ref-daley-anomalocaris'],
  },
  {
    id: 'wing-paleozoic',
    numberLabel: 'Gallery II',
    title: 'Paleozoic Seas & Early Terrestrial Pioneers',
    subtitle: 'From Armored Fishes to Sail-Backed Synapsids',
    description:
      'Examines Devonian pelagic predators, oxygen-rich Carboniferous coal swamps, and Permian Pangaean floodplains prior to the dinosaur era.',
    eraRangeLabel: '485 – 251.9 Ma',
    featuredSpeciesIds: ['dunkleosteus-terrelli', 'arthropleura-armata', 'dimetrodon-limbatus', 'diplocaulus-magnicornis'],
    featuredFossilIds: ['fossil-dunkleosteus-jaw', 'fossil-dimetrodon-sail', 'fossil-fern-compression'],
    linkedConceptIds: ['concept-fossilization', 'concept-volcanism-climate'],
    linkedEnvironmentId: 'permian-landscape',
    curatorialNotes:
      'Highlights that Dimetrodon was a non-mammalian synapsid, evolutionarily closer to mammals than to any dinosaur.',
    referenceIds: ['ref-anderson-dunkleosteus', 'ref-smithsonian-deep-time'],
  },
  {
    id: 'wing-age-of-dinosaurs',
    numberLabel: 'Gallery III',
    title: 'Age of Dinosaurs — Mesozoic Hall',
    subtitle: 'Giants of Jurassic Forests & Cretaceous Floodplains',
    description:
      'Showcases skeletal architecture, gigantism in sauropods, feathered maniraptoran theropods, and late Maastrichtian ecosystems.',
    eraRangeLabel: '251.9 – 66.0 Ma',
    featuredSpeciesIds: [
      'tyrannosaurus-rex',
      'brachiosaurus-altithorax',
      'triceratops-horridus',
      'velociraptor-mongoliensis',
      'stegosaurus-stenops',
      'archaeopteryx-lithographica',
    ],
    featuredFossilIds: ['fossil-trex-tooth', 'fossil-allosaurus-skull', 'fossil-stegosaurus-plate', 'fossil-archaeopteryx-slab'],
    linkedConceptIds: ['concept-evolution-radiation'],
    linkedEnvironmentId: 'jurassic-forest',
    curatorialNotes:
      'Every display distinguishes skeletal osteology from interpretive soft-tissue coloration and feathered integument inferences.',
    referenceIds: ['ref-hutchinson-trex', 'ref-turner-velociraptor', 'ref-taylor-brachiosaurus'],
  },
  {
    id: 'wing-ancient-oceans-skies',
    numberLabel: 'Gallery IV',
    title: 'Ancient Oceans & Mesozoic Skies',
    subtitle: 'Marine Reptiles & Powered Flight in Pterosaurs',
    description:
      'Explores independent evolutionary invasions of the sea by plesiosaurs and mosasaurs alongside the hollow-boned flight biomechanics of pterosaurs.',
    eraRangeLabel: '220 – 66.0 Ma',
    featuredSpeciesIds: ['mosasaurus-hoffmannii', 'plesiosaurus-dolichodeirus', 'pteranodon-longiceps', 'quetzalcoatlus-northropi'],
    featuredFossilIds: ['fossil-mosasaur-vertebra', 'fossil-ammonite-suture'],
    linkedConceptIds: ['concept-plate-tectonics'],
    linkedEnvironmentId: 'ancient-ocean',
    curatorialNotes:
      'Clarifies that marine reptiles and pterosaurs were distinct reptile lineages—not dinosaurs.',
    referenceIds: ['ref-witton-quetzalcoatlus', 'ref-pbdb'],
  },
  {
    id: 'wing-cenozoic-megafauna',
    numberLabel: 'Gallery V',
    title: 'Cenozoic Recovery & Ice Age Megafauna',
    subtitle: 'From Post-Impact Survival to Mammoth Steppe',
    description:
      'Follows mammalian adaptive radiation across the Paleogene and Neogene into the glacial cycles of the Pleistocene epoch.',
    eraRangeLabel: '66.0 Ma – Present',
    featuredSpeciesIds: ['mammuthus-primigenius', 'smilodon-fatalis'],
    featuredFossilIds: ['fossil-mammoth-molar', 'fossil-amber-arthropod'],
    linkedConceptIds: ['concept-evolution-radiation', 'concept-volcanism-climate'],
    linkedEnvironmentId: 'cretaceous-floodplain',
    curatorialNotes:
      'Includes permafrost and asphalt-seep preservation examples demonstrating late Pleistocene ecology.',
    referenceIds: ['ref-schulte-kpg', 'ref-pbdb'],
  },
];
