// Completely fictional seed data for a self-contained browser demo.
// No external services or real employee/customer records are used.
export const DEMO_DATE = '2026-11-30';
export const STORAGE_KEY = 'vuoroflow-demo-v1';

export function createInitialState() {
  return {
    version: 1,
    absenceSimulated: false,
    selectedTaskId: 't1',
    employees: [
      { id: 'e1', name: 'Aino Laine', initials: 'AL', shiftStart: '07:00', shiftEnd: '15:00', skills: ['perus', 'erikois'], absent: false },
      { id: 'e2', name: 'Mika Korpi', initials: 'MK', shiftStart: '07:00', shiftEnd: '15:00', skills: ['perus'], absent: false },
      { id: 'e3', name: 'Veera Saarinen', initials: 'VS', shiftStart: '07:00', shiftEnd: '15:00', skills: ['perus'], absent: false },
      { id: 'e4', name: 'Ella Nieminen', initials: 'EN', shiftStart: '07:00', shiftEnd: '15:00', skills: ['perus'], absent: false },
      { id: 'e5', name: 'Oskari Lehto', initials: 'OL', shiftStart: '07:00', shiftEnd: '15:00', skills: ['perus'], absent: false },
      { id: 'e6', name: 'Nora Salmi', initials: 'NS', shiftStart: '09:00', shiftEnd: '17:00', skills: ['perus'], absent: false },
    ],
    tasks: [
      { id: 't1', site: 'Kide-toimisto', zone: 'Pasila', start: '08:00', end: '10:00', requiredSkill: 'perus', priority: 'Korkea', assignedTo: 'e1', escalated: false, description: 'Aamusiivous: yhteiset tilat ja työpisteet.' },
      { id: 't2', site: 'Puro-laboratorio', zone: 'Kallio', start: '13:00', end: '14:30', requiredSkill: 'erikois', priority: 'Korkea', assignedTo: 'e1', escalated: false, description: 'Erikoissiivous, johon vaaditaan erillinen perehdytys.' },
      { id: 't3', site: 'Tähkä-päiväkoti', zone: 'Pasila', start: '10:45', end: '12:15', requiredSkill: 'perus', priority: 'Normaali', assignedTo: 'e2', escalated: false, description: 'Yleisten tilojen päiväsiivous.' },
      { id: 't4', site: 'Niemi-showroom', zone: 'Keskusta', start: '11:30', end: '13:00', requiredSkill: 'perus', priority: 'Normaali', assignedTo: 'e3', escalated: false, description: 'Näyttelytilan ylläpitosiivous.' },
      { id: 't5', site: 'Tammi-tila', zone: 'Pasila', start: '08:00', end: '10:00', requiredSkill: 'perus', priority: 'Normaali', assignedTo: 'e4', escalated: false, description: 'Toimiston aamusiivous.' },
      { id: 't6', site: 'Virta-keskus', zone: 'Sörnäinen', start: '07:30', end: '09:30', requiredSkill: 'perus', priority: 'Normaali', assignedTo: 'e5', escalated: false, description: 'Aula- ja neuvottelutilojen siivous.' },
      { id: 't7', site: 'Ruutu-toimisto', zone: 'Kallio', start: '12:30', end: '14:00', requiredSkill: 'perus', priority: 'Normaali', assignedTo: 'e6', escalated: false, description: 'Iltapäivän ylläpitosiivous.' },
    ],
    events: [
      { id: 'event-initial', time: '06:40', kind: 'info', title: 'Päivän suunnitelma julkaistu', detail: '7 siivouskäyntiä ja 6 työntekijää.' },
    ],
  };
}
