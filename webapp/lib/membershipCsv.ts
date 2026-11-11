// US 1.0.7 membership administration: the CSV reading half of the import. Pure functions, no database.
import type { CustomFieldDefinition, CustomFieldScalar, ImportMapping, PersonType } from '@/lib/personTypes';

export const IMPORT_MAX_ROWS = 2000;
export const IMPORT_MAX_BYTES = 2 * 1024 * 1024;

/** The targets a CSV column can be mapped to besides 'field:<key>' and 'ignore'. */
export const IMPORT_TARGETS = [
  'display_name', 'first_name', 'last_name', 'email', 'phone', 'person_type', 'membership_level', 'next_pay_due', 'member_since',
  'address_street', 'address_city', 'address_province', 'address_postal_code', 'address_country', 'pronouns', 'biography',
  'note',
] as const;

/** 1.0.7 FA-10: a header that is exactly a year from 2000 to 2100 is a membership year column. */
const YEAR_HEADER = /^(\d{4})$/;
export const yearOfHeader = (header: string): number | null => {
  const m = YEAR_HEADER.exec(header.trim());
  return m && +m[1] >= 2000 && +m[1] <= 2100 ? +m[1] : null;
};
/** The year of a 'membership_year:YYYY' target, or null when the target is anything else. */
export const yearOfTarget = (target: string): number | null => {
  const m = /^membership_year:(\d{4})$/.exec(target);
  return m && +m[1] >= 2000 && +m[1] <= 2100 ? +m[1] : null;
};
/** A year cell with one of these words (any case) means the year was paid; any other text becomes a note. */
export const PAID_WORDS = ['y', 'yes', 'paid', 'x'];

/** The delimiter of the first line (outside quotes): comma, semicolon (European Excel) or tab. */
function delimiterOf(text: string): string {
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 };
  let quoted = false;
  for (const c of text) {
    if (c === '"') quoted = !quoted;
    else if (!quoted && (c === '\n' || c === '\r')) break;
    else if (!quoted && c in counts) counts[c]++;
  }
  return Object.keys(counts).reduce((best, c) => (counts[c] > counts[best] ? c : best), ',');
}

/**
 * RFC 4180: quoted cells may hold delimiters, line breaks and doubled quotes; CRLF, LF and CR end a row; a
 * leading byte-order mark is dropped; rows with only empty cells are dropped. Throws when a quote never closes.
 */
export function parseCsv(input: string): string[][] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const delimiter = delimiterOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let openedAt = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else {
        if (c === '\n') line++;
        cell += c;
      }
    } else if (c === '"' && cell === '') {
      quoted = true;
      openedAt = line;
    } else if (c === delimiter) {
      row.push(cell);
      cell = '';
    } else if (c === '\r' || c === '\n') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      line++;
    } else cell += c;
  }
  if (quoted) throw new Error(`The file has a quote that never closes (it opens on line ${openedAt}).`);
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

/** Case, spaces and punctuation do not matter: "E-mail", "e mail" and "EMAIL" are the same header. */
export const normHeader = (header: string) => header.toLowerCase().replace(/[^a-z0-9]/g, '');

const SYNONYMS: Record<string, string[]> = {
  display_name: ['displayname', 'name', 'fullname', 'membername', 'contactname', 'member'],
  first_name: ['firstname', 'givenname', 'first', 'fname', 'forename'],
  last_name: ['lastname', 'surname', 'familyname', 'last', 'lname'],
  email: ['email', 'emailaddress', 'primaryemail', 'contactemail', 'emailaddress1', 'email1'],
  phone: ['phone', 'phonenumber', 'primaryphone', 'mobile', 'mobilephone', 'cell', 'cellphone', 'telephone', 'tel'],
  person_type: ['persontype', 'type', 'typeofperson', 'entitytype'],
  membership_level: ['membership', 'membershiplevel', 'membershiptype', 'level', 'membertype', 'memberlevel'],
  next_pay_due: [
    'nextpaydue', 'nextpay', 'renewaldue', 'renewaldate', 'renewal', 'renewdate', 'duedate', 'due', 'expires', 'expiry',
    'expirydate', 'expirationdate', 'paiduntil', 'nextrenewal', 'membershipexpires', 'renewalduedate',
  ],
  member_since: ['membersince', 'joined', 'joindate', 'joineddate', 'datejoined', 'membershipstart', 'startdate', 'membershipdate'],
  address_street: ['street', 'streetaddress', 'address', 'address1', 'addressline1', 'addressstreet'],
  address_city: ['city', 'town', 'addresscity'],
  address_province: ['province', 'state', 'provincestate', 'region', 'addressprovince'],
  address_postal_code: ['postalcode', 'postcode', 'zip', 'zipcode', 'postal', 'addresspostalcode'],
  address_country: ['country', 'addresscountry'],
  pronouns: ['pronouns', 'pronoun'],
  biography: ['biography', 'bio', 'about', 'aboutme'],
  note: ['comments', 'comment', 'notes', 'note'],
};
/** Frank's mailing list column AREA/ORG; mapped only when a custom field with the key area_org exists. */
const AREA_ORG = ['areaorg', 'area', 'organization', 'organisation', 'org', 'areaorganization'];
const SYNONYM_TARGET = new Map(Object.entries(SYNONYMS).flatMap(([target, names]) => names.map((n) => [n, target] as const)));

/** Guess the target of each column from its header. A target is used once; later columns of the same kind are ignored. */
export function detectMapping(columns: string[], fields: CustomFieldDefinition[]): ImportMapping {
  const mapping: ImportMapping = {};
  const used = new Set<string>();
  columns.forEach((column, index) => {
    const key = normHeader(column);
    const custom = fields.find((f) => normHeader(f.label) === key || normHeader(f.key) === key);
    const areaOrg = AREA_ORG.includes(key) && fields.some((f) => f.key === 'area_org') ? 'field:area_org' : null;
    const year = yearOfHeader(column);
    const target = year !== null ? `membership_year:${year}` : (areaOrg ?? SYNONYM_TARGET.get(key) ?? (custom ? `field:${custom.key}` : 'ignore'));
    mapping[index] = used.has(target) ? 'ignore' : target;
    if (target !== 'ignore') used.add(target);
  });
  return mapping;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const calendar = (y: number, m: number, d: number): string | null => {
  const iso = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso ? iso : null;
};

/**
 * YYYY-MM-DD, YYYY/MM/DD, "8 Nov 2026", "November 8, 2026", and D/M/YYYY or M/D/YYYY only when the order is
 * certain (one number is above 12). Returns null for anything it is not sure about, such as 03/04/2026.
 */
export function parseDate(input: string): string | null {
  const s = input.trim().replace(/[T ]\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/i, '');
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) return calendar(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m) {
    const [a, b, y] = [+m[1], +m[2], +m[3]];
    if (a > 12 && b <= 12) return calendar(y, b, a);
    if (b > 12 && a <= 12) return calendar(y, a, b);
    return a === b ? calendar(y, a, b) : null;
  }
  m = /^(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3,9})\.?,?[\s-]+(\d{4})$/i.exec(s);
  if (m && MONTHS.includes(m[2].slice(0, 3).toLowerCase())) return calendar(+m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1]);
  m = /^([a-z]{3,9})\.?[\s-]+(\d{1,2})(?:st|nd|rd|th)?,?[\s-]+(\d{4})$/i.exec(s);
  if (m && MONTHS.includes(m[1].slice(0, 3).toLowerCase())) return calendar(+m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2]);
  return null;
}

/** The person type a cell means, or null when it is not one of the three. */
export function parsePersonType(input: string): PersonType | null {
  const s = normHeader(input);
  if (['individual', 'person', 'member', 'single'].includes(s)) return 'individual';
  if (['household', 'family', 'familyunit'].includes(s)) return 'household';
  if (['organization', 'organisation', 'org', 'business', 'company', 'group'].includes(s)) return 'organization';
  return null;
}

/** A CSV cell as the value of a custom field of that type. The server still validates it afterwards. */
export function coerceFieldText(def: CustomFieldDefinition, raw: string): CustomFieldScalar {
  const s = raw.trim();
  if (s === '') return null;
  switch (def.fieldType) {
    case 'number': return /^-?\d+(\.\d+)?$/.test(s.replace(/,/g, '')) ? Number(s.replace(/,/g, '')) : s;
    case 'date': return parseDate(s) ?? s;
    case 'checkbox': {
      const v = s.toLowerCase();
      if (['y', 'yes', 'true', '1', 'x', 'checked'].includes(v)) return true;
      if (['n', 'no', 'false', '0', 'unchecked'].includes(v)) return false;
      return s;
    }
    case 'multi_select': return s.split(/[;|]/).map((o) => o.trim()).filter(Boolean);
    default: return s;
  }
}

/** Our export writes a leading apostrophe on cells that start with = + - @ (formula safety); read it back without it. */
export const unescapeCell = (cell: string) => (/^'[=+\-@\t\r]/.test(cell) ? cell.slice(1) : cell);
