import type { StudioMode } from '../lib/types';

function buildSyntheticBearerToken(): string {
  const parts = ['sp', 'demo', '9K4mQ2vX8nP7wR5tL3jH6yB1cF'];
  return parts.join('_');
}

export const MODE_SAMPLES: Record<StudioMode, string> = {
  pdf: [
    'ABSTRACT',
    'Modern\u00A0document pipelines frequently su\uFB00er from broken copy-paste',
    'formatting when researchers extract text from multi-column PDFs.',
    'In particular, automatic hyphen-',
    'ation splits technical terms like implemen-',
    'tation and evalua-',
    'tion across adjacent lines, while invisible zero-width\u200B markers',
    'and soft\u00ADhyphens silently corrupt search indexes\uFEFF.',
    '',
    '1. Key Findings',
    '- Ligatures such as \uFB01ndings, work\uFB02ow, and e\uFB03cient parsers',
    '  break plain-text di\uFB00 tools unless normalized first.',
    '- “Smart quotes” and em\u2014dashes often fail inside strict CLI',
    '  pipelines and BibTeX entries.',
    '',
    'Reference dataset: https://archive.example.org/papers/2026?id=482&utm_source=pdf&utm_medium=citation&fbclid=IwAR9xYz123',
  ].join('\n'),

  pii: [
    'Draft a polite follow-up email summarizing this support ticket:',
    '',
    'Applicant: Sana Mir (sana.mir@example.pk)',
    'Backup Contact: billing@northstar-labs.example',
    'Mobile (PK): +92 300-5550192 / 0321-5550148',
    'US Office: +1 (415) 555-0184',
    'CNIC: 35202-5550193-1',
    'US Tax ID: 123-45-6789',
    'Settlement IBAN: PK11 TEST 0000 0012 3456 7890',
    'Test Card: 4000 0000 0000 0002',
    'Gateway IP: 192.0.2.44',
    `Authorization: Bearer ${buildSyntheticBearerToken()}`,
    '',
    'Please confirm with sana.mir@example.pk once disbursement to PK11 TEST 0000 0012 3456 7890 is scheduled.',
  ].join('\n'),

  url: [
    'Weekly Reading Notes:',
    '1. Research paper: https://journal.example.edu/article/42?page=3&sort=recent&utm_source=newsletter&utm_medium=email&utm_campaign=spring_2026&mc_cid=8a72bc',
    '2. Video lecture: https://video.example.org/watch?v=9xKm2PqL&si=TrackingHash9981&feature=shared',
    '3. Community post: (https://social.example.net/p/C8xYz91/?igsh=MzRlODBiNWFlZA==&fbclid=IwAR3demo991).',
    '4. Product spec: https://docs.example.io/en/reference?gclid=EAIaIQobChMI123&ref=homepage&yclid=77412#section-4',
    '5. Clean wiki link: https://en.wikipedia.org/wiki/Markdown_(markup)?utm_source=share&ref_src=twsrc',
  ].join('\n'),

  table: [
    'Student Name        Department      GPA     Formula Note',
    'Amina Tariq         Computer Sci    3.92    =SUM(C2:C5)',
    'Bilal Ahmed                         3.74    +cmd|demo',
    'Hira Siddiqui       Data Systems    3.88    Verified',
    'Omar Farooq         Electrical Eng  3.65    -2+3',
  ].join('\n'),
};

export const SAMPLE_AI_REPLY_FOR_RESTORE = [
  'Subject: Disbursement Confirmation for [EMAIL_1]',
  '',
  'Hello,',
  '',
  'We verified CNIC [CNIC_1] and scheduled settlement to IBAN [IBAN_1].',
  'If anything looks off on card [CARD_1] or gateway [IPV4_1], please call [PHONE_1] or reply to [EMAIL_1].',
  'Your support header (Bearer [TOKEN_1]) has been rotated.',
].join('\n');
