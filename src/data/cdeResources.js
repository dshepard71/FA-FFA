/**
 * Official National FFA & Maine FFA Study Resources, Competency Checklists,
 * and Built-in Practice Quizzes for CDEs & LDEs.
 */
import { NATIONAL_FFA_OFFICIAL_LINKS } from './nationalFfaLinks';

export const OFFICIAL_FFA_HUB_LINKS = [
  { label: 'National FFA CDE & LDE Handbooks', url: 'https://www.ffa.org/participate/cde-lde/' },
  { label: 'Maine FFA Forms & Resources', url: 'https://www.maine.gov/doe/learning/ffa' },
];

export const CDE_LDE_STUDY_DATA = {
  'cde-forestry': {
    checklist: [
      'Review official National FFA Forestry CDE Handbook & rules',
      'Identify 30+ Maine & Northeast tree species (needles, leaves, bark)',
      'Practice timber cruising with a Biltmore stick (DBH & merchantable height)',
      'Master compass bearings, pacing, and topographic map reading',
      'Identify common forest disorders, insects, and forestry tools',
      'Complete a timed Forestry written exam practice test',
    ],
    links: [
      { label: '2025 Forestry CDE General Knowledge Exam Key (PDF)', url: '/cde-resources/forestry-2025-gk-exam-key.pdf' },
      { label: '2025 Forestry CDE Chainsaw Exam Key (PDF)', url: '/cde-resources/forestry-2025-chainsaw-exam-key.pdf' },
      { label: '2025 Forestry CDE Chainsaw Practicum Pictures (PDF)', url: '/cde-resources/forestry-2025-chainsaw-pictures.pdf' },
      { label: 'Forestry Chainsaw Practicum Study Resources (PDF)', url: '/cde-resources/forestry-chainsaw-practicum-resources.pdf' },
    ],
    quiz: [
      {
        q: 'At what height above ground is Diameter at Breast Height (DBH) measured on a standing tree?',
        options: ['3.5 feet', '4.5 feet', '5.5 feet', '6.0 feet'],
        answer: 1,
        explain: 'Standard forestry DBH is measured at 4.5 feet above ground on the uphill side of the tree.',
      },
      {
        q: 'Which Maine native conifer has soft needles bundled in groups of 5?',
        options: ['Red Pine', 'Eastern Hemlock', 'Eastern White Pine', 'Balsam Fir'],
        answer: 2,
        explain: 'Eastern White Pine (Pinus strobus) has 5 needles per fascicle (remember: W-H-I-T-E = 5 letters).',
      },
      {
        q: 'How many square feet are in one acre of forest land?',
        options: ['10,000 sq ft', '21,780 sq ft', '43,560 sq ft', '64,000 sq ft'],
        answer: 2,
        explain: 'One acre equals 43,560 square feet (or 10 square chains).',
      },
      {
        q: 'One standard surveyor’s chain equals how many feet?',
        options: ['33 feet', '50 feet', '66 feet', '100 feet'],
        answer: 2,
        explain: 'A Gunter’s chain is 66 feet long (80 chains = 1 mile).',
      },
    ],
  },

  'cde-vet-science': {
    checklist: [
      'Review official National FFA Veterinary Science CDE Handbook',
      'Master animal breed identification (companion, livestock, equine, exotic)',
      'Identify clinical instruments, surgical tools, and parasites',
      'Practice clinical & restraint practicums (knot tying, pilling, bandaging, injections)',
      'Master veterinary math (dosage calculations, dilutions, conversions)',
      'Complete a timed Veterinary Science written exam',
    ],
    links: [
      { label: '2027 Official Veterinary Science CDE Handbook (PDF)', url: '/cde-resources/vet-science-handbook-2027.pdf' },
      { label: 'Large Animal ID Pictures Packet (PDF)', url: '/cde-resources/vet-large-animal-id-pictures.pdf' },
      { label: 'Small Animal ID Pictures Packet (PDF)', url: '/cde-resources/vet-small-animal-id-pictures.pdf' },
      { label: 'Small Animal Workstream Pictures — 2023 (PDF)', url: '/cde-resources/vet-small-animal-workstream-pictures-2023.pdf' },
    ],
    quiz: [
      {
        q: 'What does the veterinary abbreviation "BID" mean on a prescription?',
        options: ['Once daily', 'Twice daily', 'Three times daily', 'Every other day'],
        answer: 1,
        explain: 'BID (bis in die) means twice a day; SID = once daily, TID = three times daily.',
      },
      {
        q: 'A dog weighs 44 lb. What is its weight in kilograms (1 kg ≈ 2.2 lb)?',
        options: ['10 kg', '20 kg', '22 kg', '88 kg'],
        answer: 1,
        explain: '44 lb ÷ 2.2 lb/kg = 20 kg.',
      },
      {
        q: 'Which route of injection is given directly under the skin?',
        options: ['IM (Intramuscular)', 'IV (Intravenous)', 'SQ / SC (Subcutaneous)', 'ID (Intradermal)'],
        answer: 2,
        explain: 'Subcutaneous (SQ or SC) injections are administered into the loose tissue just beneath the skin.',
      },
      {
        q: 'Which instrument is used to listen to heart and lung sounds?',
        options: ['Otoscope', 'Stethoscope', 'Ophthalmoscope', 'Hemostat'],
        answer: 1,
        explain: 'A stethoscope is used for auscultation of heart, lung, and gut sounds.',
      },
    ],
  },

  'cde-floriculture': {
    checklist: [
      'Review official National FFA Floriculture CDE Handbook',
      'Master floral plant, foliage, and pest/disorder identification',
      'Practice constructing a corsage, boutonniere, and bud vase / arrangement',
      'Practice greenhouse management & floral pricing/order practicums',
      'Complete a timed Floriculture general knowledge exam',
    ],
    quiz: [
      {
        q: 'Which floral design principle refers to the pleasing relationship in size and shape among objects?',
        options: ['Rhythm', 'Proportion', 'Harmony', 'Accent'],
        answer: 1,
        explain: 'Proportion describes the relative size and scale of flowers, foliage, and the container.',
      },
      {
        q: 'What is the ideal refrigerator storage temperature range for most common cut flowers (like roses and carnations)?',
        options: ['20°F–28°F', '33°F–38°F', '50°F–60°F', '65°F–72°F'],
        answer: 1,
        explain: 'Most temperate cut flowers store best at 33°F–38°F with high humidity (tropicals need warmer ~55°F).',
      },
      {
        q: 'What does the three-number ratio (e.g., 20-10-20) on a greenhouse fertilizer bag represent?',
        options: ['Carbon-Hydrogen-Oxygen', 'Nitrogen-Phosphorus-Potassium', 'Calcium-Magnesium-Sulfur', 'Iron-Zinc-Boron'],
        answer: 1,
        explain: 'Fertilizer analysis is always listed as N-P-K (Nitrogen, Phosphorus as P2O5, Potassium as K2O).',
      },
    ],
  },

  'cde-livestock': {
    checklist: [
      'Review official National FFA Livestock Evaluation CDE Handbook',
      'Practice placing market & breeding classes (beef, sheep, swine, meat goats)',
      'Master EPD (Expected Progeny Differences) & performance data scenarios',
      'Write and deliver 2-minute sets of oral reasons clearly and confidently',
      'Complete a team breeding/keep-cull exercise',
    ],
    links: [
      { label: '2026 Official Livestock Evaluation CDE Handbook (PDF)', url: '/cde-resources/livestock-evaluation-handbook-2026.pdf' },
    ],
    quiz: [
      {
        q: 'In beef cattle EPDs, what does "BW" stand for?',
        options: ['Body Width', 'Birth Weight', 'Backfat Weight', 'Breeding Worth'],
        answer: 1,
        explain: 'BW stands for Birth Weight EPD, an indicator of calving ease.',
      },
      {
        q: 'Which trait is most important first when evaluating market hogs or steers for lean red meat yield?',
        options: ['Ear length', 'Muscle volume & trimness', 'Coat color', 'Tail set'],
        answer: 1,
        explain: 'Muscle volume and appropriate leanness/finish drive carcass cutability and value.',
      },
      {
        q: 'In a livestock judging class of 4 animals, what is the maximum possible score for a perfect placing?',
        options: ['25 points', '50 points', '100 points', '150 points'],
        answer: 1,
        explain: 'Each placing class and each set of oral reasons is scored out of 50 points.',
      },
    ],
  },

  'lde-parli-pro': {
    checklist: [
      'Review official National FFA Parliamentary Procedure LDE Handbook',
      'Memorize the Table of Motions (Privileged, Subsidiary, Incidental, Main)',
      'Know vote requirements (Majority vs. 2/3) and debatability for each motion',
      'Practice a 10-minute mock chapter business meeting with 5+ abilities',
      'Practice Secretary minutes drill and oral questions',
    ],
    quiz: [
      {
        q: 'Which vote is required to adopt "Previous Question" (to close debate immediately)?',
        options: ['Simple majority', 'Two-thirds (2/3) vote', 'Unanimous consent only', 'Chair’s decision'],
        answer: 1,
        explain: 'Because Previous Question limits a member’s right to debate, it requires a 2/3 vote and is not debatable.',
      },
      {
        q: 'Which motion does NOT require a second?',
        options: ['Main Motion', 'Amend', 'Point of Order', 'Refer to a Committee'],
        answer: 2,
        explain: 'Point of Order is an incidental motion that can interrupt a speaker and does not require a second.',
      },
      {
        q: 'Which privileged motion has the highest precedence (rank) among standard motions?',
        options: ['Recess', 'Adjourn', 'Fix the Time to Which to Adjourn', 'Lay on the Table'],
        answer: 2,
        explain: 'Fix the Time to Which to Adjourn outranks Adjourn and Recess when another question is pending.',
      },
    ],
  },

  'lde-creed': {
    checklist: [
      'Memorize Paragraph 1 & 2 of the FFA Creed word-for-word',
      'Memorize Paragraph 3, 4 & 5 of the FFA Creed word-for-word',
      'Practice vocal variety, pacing, eye contact, and posture in Official Dress',
      'Practice answering 5 minutes of judges’ questions on the Creed’s meaning',
    ],
    quiz: [
      {
        q: 'Who wrote the FFA Creed?',
        options: ['Henry Groseclose', 'E.M. Tiffany', 'Leslie Applegate', 'Carlton Patton'],
        answer: 1,
        explain: 'E.M. Tiffany wrote the FFA Creed, which was adopted at the 3rd National FFA Convention in 1930.',
      },
      {
        q: 'How many paragraphs are in the FFA Creed?',
        options: ['3', '4', '5', '6'],
        answer: 2,
        explain: 'The FFA Creed has 5 paragraphs, each beginning with "I believe..."',
      },
    ],
  },

  'cde-tractor': {
    checklist: [
      'Study Maine Safe Tractor Driving rules & written safety exam materials',
      'Practice the pre-operation tractor safety inspection checklist',
      'Practice two-wheel and four-wheel trailer backing & obstacle course',
      'Review PTO, ROPS, SMV emblem, and hitching safety standards',
    ],
    quiz: [
      {
        q: 'Where should a heavy load ALWAYS be hitched on a farm tractor to prevent rearward overturns?',
        options: ['To the rear axle', 'To the top link', 'Only to the drawbar', 'To the ROPS frame'],
        answer: 2,
        explain: 'Hitching above the drawbar shifts leverage and can flip a tractor backward in less than a second.',
      },
      {
        q: 'What does ROPS stand for on a tractor?',
        options: ['Rear Operation Power System', 'Roll-Over Protective Structure', 'Rotational Output Pin Safety', 'Rapid Oil Pressure Sensor'],
        answer: 1,
        explain: 'ROPS (Roll-Over Protective Structure) combined with a fastened seatbelt is the #1 protection against tractor rollovers.',
      },
    ],
  },

  'cde-nursery': {
    checklist: [
      'Review official National FFA Nursery & Landscape CDE Handbook & Orientation Packet',
      'Master landscape plant identification (trees, shrubs, perennials, annuals, turf)',
      'Master pest, disorder, and beneficial insect identification',
      'Practice landscape plan reading and estimating calculations (markup, cubic feet, flats, labor)',
      'Practice hands-on team skills and equipment operation (chainsaw, trimmer, blower)',
      'Complete timed Nursery & Landscape Written & Estimating exams in the Testing Center',
    ],
    links: [
      { label: 'National Handbook (Rules, ID Lists & Scorecards)', url: 'https://drive.google.com/file/d/19GI3fZuhIE8wvtIuY-jGjCQeqwjuwWSH/view?usp=drive_link' },
      { label: 'National Contest Orientation Packet', url: 'https://drive.google.com/file/d/1zDDykbw53im-3PGRPgb8-154QuDvVYWj/view?usp=sharing' },
      { label: 'National FFA Past Tests & Practicums (Box Folder)', url: 'https://ffa.app.box.com/s/jkh4i82rjpxf78u17rfdjwl4ixxh1a5p' },
      { label: 'General Knowledge Quizlet #1', url: 'https://quizlet.com/262629641/nursery-landscape-cde-flash-cards/' },
      { label: 'General Knowledge Quizlet #2 (Multiple Choice)', url: 'https://quizlet.com/183048003/nursery-landscape-cde-flash-cards/' },
      { label: 'Updated Plant ID Quizlet (Rayna Wales)', url: 'https://quizlet.com/820371037/2024-nl-plant-id-flash-cards/?i=3xpkhu&x=1jqY' },
      { label: 'Pest, Disorders & Beneficial Insects Quizlet', url: 'https://quizlet.com/471844720/nursery-landscape-pests-flash-cards/' },
      { label: 'Plant & Pest ID Quizlet (Starter)', url: 'https://quizlet.com/360223210/nursery-landscape-cde-flash-cards/' },
      { label: 'Plant ID Quizlet (Supplemental)', url: 'https://quizlet.com/211132060/nurserylandscape-plant-id-flash-cards/' },
      { label: 'YouTube: Starting Landscape Equipment Playlist', url: 'https://youtube.com/playlist?list=PLARqBTM7NRDsw6WFOK7VD36uEVdVxNmrr' },
      { label: 'YouTube: How to Start a Stihl Chainsaw', url: 'https://youtu.be/nT-C_NJd5mQ' },
    ],
    quiz: [],
  },

  'cde-horse': {
    checklist: [
      'Review 2027 Official Horse Evaluation CDE Handbook',
      'Practice halter and performance horse class placings & oral reasons',
      'Master horse breeds, tack identification, hoof parts, and equine genetics',
      'Complete team management and equine selection scenarios',
    ],
    links: [
      { label: 'Horse Breed & Tack ID Key — 2023 (PDF)', url: '/cde-resources/horse-breed-tack-id-2023.pdf' },
      { label: 'Equine Genetics Activity Key — 2022 (PDF)', url: '/cde-resources/horse-genetics-activity-2022.pdf' },
      { label: 'Hoof Parts Activity Key — 2022 (PDF)', url: '/cde-resources/horse-hoof-parts-2022.pdf' },
    ],
    quiz: [],
  },

  'cde-ag-mech': {
    checklist: [
      'Review National FFA Ag Tech & Mechanical Systems Handbook and Maine State Format',
      'Study tool identification and small engine parts identification',
      'Practice electrical, machinery, structural, environmental, and compact equipment math',
      'Complete timed 2024 Ag Tech & Mechanical Systems practice exam in the Testing Center',
    ],
    links: [
      { label: 'National FFA Ag Mechanics Handbook', url: 'https://drive.google.com/file/d/1yEKU7s3lmgXZAfMo-7Oq1Qcz43TL77vS/view?usp=sharing' },
      { label: 'Maine State Ag Mechanics Contest Format', url: 'https://drive.google.com/file/d/17BHj1KteJfnR6Cql-yKIPTRpN9YWzDru/view?usp=sharing' },
      { label: 'National FFA Past Tests & Practicums (Box Folder)', url: 'https://ffa.app.box.com/s/lm54vln05kzwexi6nx5rzajzrc1d5dxx/folder/52339723637' },
      { label: 'Ag Mechanics Tool ID Quizlet #1', url: 'https://quizlet.com/750772607/ag-mechanics-cde-tool-id-flash-cards/?x=1jqt' },
      { label: 'Ag Mechanics Tool ID Quizlet #2', url: 'https://quizlet.com/37482034/ag-mechanics-tool-id-flash-cards/?x=1jqt' },
      { label: 'Small Engine Parts ID Contest Guidelines', url: 'https://docs.google.com/document/d/1h2YQUSeX0CVIxo7EuRfJsEobmIQSgUeS/edit?usp=sharing&ouid=110838362634190370853&rtpof=true&sd=true' },
    ],
    quiz: [],
  },

  'lde-prepared': {
    checklist: [
      'Review 2027 Official Prepared Public Speaking LDE Handbook & rubric',
      'Select an agricultural topic and research credible sources (APA format)',
      'Write a 6-to-8-minute manuscript and submit by the deadline',
      'Practice delivery, eye contact, vocal variety, and 5-minute judges’ Q&A',
    ],
    links: [
      { label: '2027 Official Prepared Public Speaking Handbook (PDF)', url: '/cde-resources/prepared-public-speaking-handbook-2027.pdf' },
    ],
    quiz: [],
  },

  'lde-extemp': {
    checklist: [
      'Review official Extemporaneous Public Speaking LDE rules & time limits (30 min prep, 4–6 min speech)',
      'Organize approved reference materials across the 6 topic areas',
      'Practice drawing random questions from the 2025 Extemporaneous Questions bank',
      'Practice 5-minute judges’ Q&A after each speech',
    ],
    links: [
      { label: '2025 National FFA Extemporaneous Practice Questions (.docx)', url: '/cde-resources/extemp-questions-2025.docx' },
    ],
    quiz: [],
  },

  'lde-employment': {
    checklist: [
      'Review official National FFA Employment Skills LDE Handbook',
      'Draft and polish a 1-page resume and tailored cover letter',
      'Practice completing a job application neatly and accurately',
      'Complete a mock 15-minute personal interview and telephone/networking round',
      'Write a professional thank-you / follow-up letter',
    ],
    quiz: [
      {
        q: 'Within how long should you send a thank-you follow-up note after a job interview?',
        options: ['Within 24–48 hours', 'After 2 weeks', 'Only if you get hired', 'After 1 month'],
        answer: 0,
        explain: 'Sending a concise thank-you email or letter within 24–48 hours reinforces your interest and professionalism.',
      },
      {
        q: 'Which technique is best for answering behavioral interview questions ("Tell me about a time...")?',
        options: ['One-word answers', 'STAR method (Situation, Task, Action, Result)', 'Reading your resume aloud', 'Changing the subject'],
        answer: 1,
        explain: 'The STAR method keeps your real-life examples clear, structured, and results-focused.',
      },
    ],
  },
};

export function getStudyDataForEvent(eventId, eventName = '') {
  const base = CDE_LDE_STUDY_DATA[eventId] || {
    checklist: [
      `Review official National FFA / Maine FFA rules for ${eventName || 'this event'}`,
      'Review past exam questions, rubrics, and scorecards',
      'Practice hands-on practicums or speaking components with teammates/advisor',
      'Complete a timed full practice run before Maine State Convention',
    ],
    links: [],
    quiz: [],
  };

  const official = NATIONAL_FFA_OFFICIAL_LINKS[eventId] || [];
  const existingLinks = base.links || [];
  const seenUrls = new Set(existingLinks.map((l) => l.url));
  const mergedLinks = [
    ...official.filter((l) => !seenUrls.has(l.url)),
    ...existingLinks,
  ];

  return {
    ...base,
    links: mergedLinks,
  };
}
