export const ROLES = [
  { id: 'member', label: 'FFA Member', description: 'Access CDEs, LDEs, SAEs, POA, and Chapter News' },
  { id: 'officer', label: 'Chapter Officer', description: 'Member access plus assigned Officer desk(s)' },
  { id: 'parent', label: 'Parent / Guardian', description: 'Parent Hub: calendar, news, approved photos, volunteer sign-ups & linked student progress' },
  { id: 'advisor', label: 'Ag Teacher / Advisor', description: 'Full admin access, role management, and advisor collaboration' },
  // Future Phase 2 roles (reserved in data model)
  { id: 'alumni', label: 'Alumni & Supporter (Phase 2)', description: 'Future volunteer & supporter portal', future: true },
  { id: 'executive_board', label: 'Executive Board (Phase 2)', description: 'Future board approval workflow', future: true },
];

export const SCHOOL_EMAIL_DOMAINS = ['@fryeburgacademy.org', '@myfryeburg.org'];

export function isFryeburgSchoolEmail(email = '') {
  const clean = String(email).trim().toLowerCase();
  return SCHOOL_EMAIL_DOMAINS.some((domain) => clean.endsWith(domain));
}

export const OFFICER_POSITIONS = [
  {
    id: 'president',
    label: 'President',
    shortLabel: 'Pres.',
    station: 'Rising Sun',
    description: 'Leads meetings, appoints committees, and evaluates POA progress.',
    deskPath: '/officers/leadership',
  },
  {
    id: 'vice_president',
    label: 'Vice President',
    shortLabel: 'VP',
    station: 'Plow',
    description: 'Coordinates committees, assists with POA development, and steps in for the President.',
    deskPath: '/officers/leadership',
  },
  {
    id: 'secretary',
    label: 'Secretary',
    shortLabel: 'Sec.',
    station: 'Ear of Corn',
    description: 'Prepares meeting agendas & minutes, tracks attendance, and maintains the Secretary’s Book.',
    deskPath: '/officers/secretary',
  },
  {
    id: 'treasurer',
    label: 'Treasurer',
    shortLabel: 'Treas.',
    station: 'Emblem of Washington',
    description: 'Manages chapter finances, monthly Treasurer’s reports, receipts, and fundraisers.',
    deskPath: '/officers/treasurer',
  },
  {
    id: 'reporter',
    label: 'Reporter',
    shortLabel: 'Rep.',
    station: 'Flag',
    description: 'Publishes chapter news, media updates, newsletters, and event photos.',
    deskPath: '/officers/reporter',
  },
  {
    id: 'sentinel',
    label: 'Sentinel',
    shortLabel: 'Sent.',
    station: 'Door',
    description: 'Welcomes guests, prepares meeting rooms & equipment, and maintains order.',
    deskPath: '/officers/sentinel',
  },
];

export const DEFAULT_SCHOOL_YEAR = '2026–2027';

export const SCHOOL_YEAR_OPTIONS = [
  '2025–2026',
  '2026–2027',
  '2027–2028',
  '2028–2029',
  '2029–2030',
];

export function getNextSchoolYear(schoolYear = DEFAULT_SCHOOL_YEAR) {
  const m = String(schoolYear).match(/(\d{4})\D+(\d{4})/);
  if (!m) return '2027–2028';
  return `${Number(m[1]) + 1}–${Number(m[2]) + 1}`;
}

export const POA_DIVISIONS = [
  {
    id: 'Growing Leaders',
    color: 'blue',
    description: 'Leadership, healthy lifestyle, scholarship, personal growth, and career success.',
  },
  {
    id: 'Building Communities',
    color: 'emerald',
    description: 'Environmental, human resources, citizenship, stakeholder engagement, and economic development.',
  },
  {
    id: 'Strengthening Agriculture',
    color: 'amber',
    description: 'Support group, chapter recruitment, safety, agricultural advocacy, and agricultural literacy.',
  },
];

export const POA_QUALITY_STANDARDS = {
  'Growing Leaders': [
    'Leadership',
    'Healthy Lifestyle',
    'Scholarship',
    'Personal Growth',
    'Career Success',
  ],
  'Building Communities': [
    'Environmental',
    'Human Resources',
    'Citizenship',
    'Stakeholder Engagement',
    'Economic Development',
  ],
  'Strengthening Agriculture': [
    'Support Group',
    'Chapter Recruitment',
    'Safety',
    'Agricultural Advocacy',
    'Agricultural Literacy',
  ],
};

export const SAE_TYPES = [
  'Foundational',
  'Entrepreneurship / Ownership',
  'Placement / Internship',
  'Research & Experimentation',
  'School-Based Enterprise',
  'Service-Learning',
];

export const CDE_LDE_CATALOG = [
  // Career Development Events (CDEs) — 19 National + Agriscience Fair + Safe Tractor Driving (State-Only)
  { id: 'cde-ag-comm', type: 'CDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Agricultural Communications', teamSize: 'Team (4)', summary: 'Teams create a comprehensive media plan and compete in practicums such as journalistic writing, video production, and web design.' },
  { id: 'cde-ag-sales', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Agricultural Sales', teamSize: 'Team (4)', summary: 'Students deliver an individual sales pitch, handle customer objections, complete a written exam, and collaborate on a team sales strategy.' },
  { id: 'cde-ag-mech', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Agricultural Technology & Mechanical Systems', teamSize: 'Team (4)', summary: 'Competitors solve technical problems and complete hands-on practicums across machinery, electrical, structural, environmental, and compact equipment systems.' },
  { id: 'cde-agriscience', type: 'CDE', level: 'National / State', defaultAvailability: 'offered', name: 'Agriscience Fair', teamSize: 'Individual or Team (2)', summary: 'Students conduct a scientific research project in agriculture and present their written report and display board across six specialized categories.' },
  { id: 'cde-agronomy', type: 'CDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Agronomy', teamSize: 'Team (4)', summary: 'Students evaluate soil profiles, identify crops, weeds, insects, and diseases, and solve agronomic management problems.' },
  { id: 'cde-dairy', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Dairy Cattle Evaluation & Management', teamSize: 'Team (4)', summary: 'Competitors evaluate dairy cattle conformation, defend placings with oral reasons, and analyze herd management records.' },
  { id: 'cde-enr', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Environmental & Natural Resources', teamSize: 'Team (4)', summary: 'Teams complete hands-on practicums in water quality, soil analysis, GPS/mapping, and wildlife identification alongside a written environmental exam.' },
  { id: 'cde-farm-biz', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Farm & Agribusiness Management', teamSize: 'Team (4)', summary: 'Students apply economic principles to analyze farm financial records, evaluate budgets, and solve real-world agricultural business scenarios.' },
  { id: 'cde-floriculture', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Floriculture', teamSize: 'Team (4)', summary: 'Competitors identify floral plants and pests, construct floral arrangements, take a written exam, and complete greenhouse management practicums.' },
  { id: 'cde-food-sci', type: 'CDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Food Science & Technology', teamSize: 'Team (4)', summary: 'Teams develop a new food product concept and complete sensory evaluation, food safety, and quality assurance practicums.' },
  { id: 'cde-forestry', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Forestry', teamSize: 'Team (4)', summary: 'Students identify trees and forestry equipment, measure timber volume, read topographic maps, and solve forest management problems.' },
  { id: 'cde-horse', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Horse Evaluation', teamSize: 'Team (4)', summary: 'Competitors judge halter and performance horse classes, deliver oral reasons, and solve equine management scenarios.' },
  { id: 'cde-livestock', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Livestock Evaluation', teamSize: 'Team (4)', summary: 'Students evaluate market and breeding classes of beef, sheep, swine, and goats, give oral reasons, and complete a team breeding exercise.' },
  { id: 'cde-marketing', type: 'CDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Marketing Plan', teamSize: 'Team (3)', summary: 'Teams research, write, and present a comprehensive marketing plan for an existing agricultural product or business.' },
  { id: 'cde-meats', type: 'CDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Meats Evaluation & Technology', teamSize: 'Team (4)', summary: 'Competitors identify retail meat cuts, grade beef carcasses, evaluate meat formulations, and solve meat industry math problems.' },
  { id: 'cde-milk', type: 'CDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Milk Quality & Products', teamSize: 'Team (4)', summary: 'Students identify milk flavor defects, score dairy products, distinguish real vs. artificial dairy foods, and complete a milk marketing exam.' },
  { id: 'cde-nursery', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Nursery & Landscape', teamSize: 'Team (4)', summary: 'Competitors identify landscape plants and tools, read landscape blueprints, calculate estimates, and perform nursery propagation or planting practicums.' },
  { id: 'cde-poultry', type: 'CDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Poultry Evaluation', teamSize: 'Team (4)', summary: 'Students evaluate live birds, ready-to-cook carcasses, and interior/exterior egg quality, and identify processed poultry parts.' },
  { id: 'cde-tractor', type: 'CDE', level: 'State-Only', defaultAvailability: 'offered', name: 'Safe Tractor Driving', teamSize: 'Individual', summary: 'Competitors take a written safety exam, complete a pre-operation tractor inspection, and navigate a timed obstacle course.' },
  { id: 'cde-vet-science', type: 'CDE', level: 'National', defaultAvailability: 'offered', name: 'Veterinary Science', teamSize: 'Team (4)', summary: 'Students identify animal breeds, parasites, and clinical instruments, perform hands-on handling/clinical practicums, and take a written exam.' },

  // Leadership Development Events (LDEs) — 6 National + Discussion Meet & Middle School Quiz (State-Only)
  { id: 'lde-ag-issues', type: 'LDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Agricultural Issues Forum', teamSize: 'Team (3–7)', summary: 'Teams research both sides of a current agricultural issue and present an interactive portfolio and forum presentation to a panel of judges.' },
  { id: 'lde-conduct', type: 'LDE', level: 'National', defaultAvailability: 'not_in_maine', name: 'Conduct of Chapter Meetings', teamSize: 'Team (7)', summary: 'Designed for younger members (grades 7–9), teams conduct official FFA opening and closing ceremonies and demonstrate basic parliamentary procedure.' },
  { id: 'lde-creed', type: 'LDE', level: 'National', defaultAvailability: 'offered', name: 'Creed Speaking', teamSize: 'Individual (Grades 7–9)', summary: 'Members in grades 7–9 recite the five-paragraph FFA Creed from memory and answer judges’ questions about its meaning and agricultural values.' },
  { id: 'lde-discussion', type: 'LDE', level: 'State-Only', defaultAvailability: 'offered', name: 'Discussion Meet', teamSize: 'Individual', summary: 'Competitors participate in a collaborative, panel-style roundtable discussion to analyze and propose solutions for current agricultural policy issues.' },
  { id: 'lde-employment', type: 'LDE', level: 'National', defaultAvailability: 'offered', name: 'Employment Skills', teamSize: 'Individual', summary: 'Students complete a simulated job search process, including a resume, cover letter, job application, mock interview, and follow-up correspondence.' },
  { id: 'lde-extemp', type: 'LDE', level: 'National', defaultAvailability: 'offered', name: 'Extemporaneous Public Speaking', teamSize: 'Individual', summary: 'Competitors draw an agricultural topic on-site, prepare a 4-to-6-minute speech within 30 minutes using approved references, and answer judges’ questions.' },
  { id: 'lde-ms-quiz', type: 'LDE', level: 'State-Only', defaultAvailability: 'offered', name: 'Middle School Quiz', teamSize: 'Team (Grades 7–8)', summary: 'Middle school members test their foundational knowledge of FFA history, traditions, and bylaws based on the Official FFA Manual.' },
  { id: 'lde-parli-pro', type: 'LDE', level: 'National', defaultAvailability: 'offered', name: 'Parliamentary Procedure', teamSize: 'Team (6)', summary: 'Teams take a parliamentary law exam, conduct a mock chapter business meeting using Robert’s Rules of Order, and complete minutes and problem-solving practicums.' },
  { id: 'lde-prepared', type: 'LDE', level: 'National', defaultAvailability: 'offered', name: 'Prepared Public Speaking', teamSize: 'Individual', summary: 'Students write and deliver an original 6-to-8-minute speech on a current agricultural topic, followed by a 5-minute question-and-answer session.' },
];

export const STANDARD_FFA_AGENDA_ITEMS = [
  { id: 'opening', title: 'Opening Ceremonies', presenter: 'Officer Team', minutes: 5, notes: 'Official FFA Opening Ceremonies & Pledge of Allegiance' },
  { id: 'minutes', title: 'Reading & Approval of Minutes', presenter: 'Secretary', minutes: 5, notes: 'Review minutes from previous chapter meeting' },
  { id: 'treasurer', title: 'Treasurer’s Report', presenter: 'Treasurer', minutes: 5, notes: 'Monthly balance, income, expenses, and fundraiser update' },
  { id: 'officers', title: 'Officer & Committee Reports', presenter: 'Officers / Chairs', minutes: 10, notes: 'POA committee updates, Reporter news, Sentinel announcements' },
  { id: 'unfinished', title: 'Unfinished Business', presenter: 'President', minutes: 10, notes: '' },
  { id: 'new', title: 'New Business', presenter: 'President', minutes: 15, notes: '' },
  { id: 'cde-sae', title: 'CDE / LDE & SAE Announcements', presenter: 'Advisor / Officers', minutes: 5, notes: 'Upcoming practices, contest sign-ups, and deadlines' },
  { id: 'closing', title: 'Closing Ceremonies & Adjournment', presenter: 'Officer Team', minutes: 5, notes: 'Official FFA Closing Ceremonies' },
];

export function isAdvisor(profile) {
  return profile?.role === 'advisor';
}

export function isParent(profile) {
  return profile?.role === 'parent';
}

export function isPendingAccount(profile) {
  return profile?.role === 'pending' || profile?.role === 'declined';
}

export function getOfficerPositions(profile) {
  if (!profile) return [];
  if (Array.isArray(profile.officerPositions)) return profile.officerPositions;
  if (profile.officerPosition) return [profile.officerPosition];
  return [];
}

export function isOfficer(profile) {
  return profile?.role === 'officer' && getOfficerPositions(profile).length > 0;
}

export function hasOfficerPosition(profile, positionId) {
  if (isAdvisor(profile)) return true;
  if (profile?.role !== 'officer') return false;
  return getOfficerPositions(profile).includes(positionId);
}

export function hasAnyOfficerPosition(profile, positionIds = []) {
  if (isAdvisor(profile)) return true;
  if (profile?.role !== 'officer') return false;
  const held = getOfficerPositions(profile);
  return positionIds.some((id) => held.includes(id));
}

export function getOfficerPositionLabels(profile) {
  const held = getOfficerPositions(profile);
  return held
    .map((id) => OFFICER_POSITIONS.find((p) => p.id === id)?.label)
    .filter(Boolean);
}

export function getRoleSummary(profile) {
  if (!profile) return 'Guest';
  if (profile.role === 'pending') return 'Pending Advisor Approval';
  if (profile.role === 'parent') return 'Parent / Guardian';
  if (profile.role === 'advisor') return 'Ag Teacher / Advisor';
  if (profile.role === 'officer') {
    const labels = getOfficerPositionLabels(profile);
    return labels.length > 0 ? labels.join(' & ') : 'Chapter Officer';
  }
  if (profile.role === 'alumni') return 'Alumni & Supporter';
  if (profile.role === 'executive_board') return 'Executive Board';
  return 'FFA Member';
}
