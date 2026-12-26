/**
 * Genuine Creative Hands Academy photographs supplied by the school
 * (`G:\CHA Images`) and optimised into `public/assets/cha/`.
 *
 * Captions in the CMS and on the public site describe only what is visible in
 * each photograph; they do not assign an official date, event name or facility
 * claim to any image.
 */
export const CHA_IMAGES = {
  logo: '/assets/cha/logo.png',
  /** Original JPEG emblem (white background) kept for legacy links and metadata. */
  logoJpg: '/assets/cha/logo.jpg',
  logoAlt: '/assets/cha/logo-alt.jpg',
  hero: '/assets/cha/hero.jpg',
  about: '/assets/cha/about.jpg',
  pupilsCultural: '/assets/cha/pupils-cultural.jpg',
  pupilsMural: '/assets/cha/pupils-mural.jpg',
  culturalDance: '/assets/cha/cultural-dance.jpg',
  pupilCultural: '/assets/cha/pupil-cultural.jpg',
  pupilArt1: '/assets/cha/pupil-art-1.jpg',
  pupilArt2: '/assets/cha/pupil-art-2.jpg',
  pupilArt3: '/assets/cha/pupil-art-3.jpg',
  pupilArt4: '/assets/cha/pupil-art-4.jpg',
  pupilArt5: '/assets/cha/pupil-art-5.jpg',
  campusWalkway: '/assets/cha/campus-walkway.jpg',
  campusSculpture: '/assets/cha/campus-sculpture.jpg',
  campusGarden: '/assets/cha/campus-garden.jpg',
  campusSculpture2: '/assets/cha/campus-sculpture-2.jpg',
  campusHands: '/assets/cha/campus-hands.jpg',
  classroomBlock: '/assets/cha/classroom-block.jpg',
  pupilsGroup: '/assets/cha/pupils-group.jpg',
  pupilsActivity: '/assets/cha/pupils-activity.jpg',
  anniversary: '/assets/cha/anniversary-6.jpg',
} as const;

/** Default share image used for Open Graph / Twitter cards and JSON-LD. */
export const DEFAULT_OG_IMAGE = CHA_IMAGES.hero;

/**
 * Gallery seed used when the database has no published photographs. Each row
 * mirrors the shape of a `gallery_images` record (category is resolved by the
 * caller from the slug).
 */
export const GALLERY_SEED = [
  { category: 'campus', title: 'Campus garden walkway', caption: 'A planted walkway on the Creative Hands Academy campus.', image_url: CHA_IMAGES.campusWalkway, alt_text: 'Planted walkway and garden on the school campus', sort_order: 1 },
  { category: 'campus', title: 'Campus sculpture', caption: 'A stone sculpture in the school garden.', image_url: CHA_IMAGES.campusSculpture, alt_text: 'Stone sculpture in the Creative Hands Academy garden', sort_order: 2 },
  { category: 'campus', title: 'School grounds', caption: 'Green grounds and trees on the school campus.', image_url: CHA_IMAGES.campusGarden, alt_text: 'Green school grounds with trees', sort_order: 3 },
  { category: 'campus', title: 'Garden sculpture', caption: 'An outdoor sculpture in the campus garden.', image_url: CHA_IMAGES.campusSculpture2, alt_text: 'Outdoor sculpture in the school garden', sort_order: 4 },
  { category: 'campus', title: 'Hands sculpture', caption: 'A hand sculpture on the school grounds.', image_url: CHA_IMAGES.campusHands, alt_text: 'Sculpture of hands on the school grounds', sort_order: 5 },
  { category: 'students', title: 'Pupils in cultural attire', caption: 'Creative Hands Academy pupils dressed in colourful cultural attire.', image_url: CHA_IMAGES.hero, alt_text: 'Creative Hands Academy pupils in colourful cultural attire', sort_order: 6 },
  { category: 'students', title: 'Pupils and teachers', caption: 'Pupils and their teachers on campus.', image_url: CHA_IMAGES.pupilsCultural, alt_text: 'Pupils in cultural attire standing with teachers', sort_order: 7 },
  { category: 'students', title: 'Pupils at the school mural', caption: 'Pupils gathered beside a carved wall mural at school.', image_url: CHA_IMAGES.pupilsMural, alt_text: 'Pupils looking at a carved mural on the school wall', sort_order: 8 },
  { category: 'students', title: 'Pupil in cultural attire', caption: 'A Creative Hands Academy pupil in cultural attire.', image_url: CHA_IMAGES.pupilCultural, alt_text: 'Pupil in colourful cultural attire', sort_order: 9 },
  { category: 'classrooms', title: 'Drawing a car', caption: 'A pupil colouring a car drawing during class.', image_url: CHA_IMAGES.pupilArt1, alt_text: 'Pupil colouring a drawing of a car', sort_order: 10 },
  { category: 'classrooms', title: 'Colouring shapes', caption: 'A pupil colouring shapes in an exercise book.', image_url: CHA_IMAGES.pupilArt2, alt_text: 'Pupil colouring shapes in a workbook', sort_order: 11 },
  { category: 'classrooms', title: 'Pencil drawing', caption: 'A pupil practising a pencil drawing.', image_url: CHA_IMAGES.pupilArt3, alt_text: 'Pupil drawing carefully with a pencil', sort_order: 12 },
  { category: 'classrooms', title: 'Drawing a basket', caption: 'A pupil colouring a basket illustration.', image_url: CHA_IMAGES.pupilArt4, alt_text: 'Pupil colouring a basket drawing', sort_order: 13 },
  { category: 'classrooms', title: 'Butterfly artwork', caption: 'A pupil colouring a butterfly drawing.', image_url: CHA_IMAGES.pupilArt5, alt_text: 'Pupil colouring a butterfly drawing', sort_order: 14 },
  { category: 'activities', title: 'Cultural dance', caption: 'Pupils taking part in a cultural dance display.', image_url: CHA_IMAGES.culturalDance, alt_text: 'Pupils performing a cultural dance', sort_order: 15 },
  { category: 'activities', title: 'Celebration with the school emblem', caption: 'Pupils celebrating at the library display board.', image_url: CHA_IMAGES.about, alt_text: 'Pupils celebrating in front of a Creative Hands Academy display', sort_order: 16 },
] as const;
