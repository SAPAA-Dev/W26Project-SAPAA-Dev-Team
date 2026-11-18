import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';

const root = join(__dirname, '../../..');
const forest = postcss.parse(readFileSync(join(root, 'app/v2/forest.css'), 'utf8'));
const globals = postcss.parse(readFileSync(join(root, 'app/globals.css'), 'utf8'));

function declarations(selector: string) {
  const values: Record<string, string> = {};
  for (const stylesheet of [globals, forest]) {
    stylesheet.walkRules(rule => {
      if (rule.selector !== selector && !rule.selectors.includes(selector)) return;
      rule.walkDecls(declaration => { values[declaration.prop] = declaration.value; });
    });
  }
  return values;
}

function palette(night: boolean) {
  const values = { ...declarations(':root'), ...declarations('.v2'), ...(night ? declarations(".v2[data-theme='night']") : {}) };
  function resolve(value: string): string {
    return value.replace(/var\((--[\w-]+)\)/g, (match, name: string) => values[name] ? resolve(values[name]) : match);
  }
  return (name: string) => resolve(values[name]);
}

function luminance(hex: string) {
  const channels = hex.slice(1).match(/../g)!.map(channel => parseInt(channel, 16) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(first: string, second: string) {
  const firstLuminance = luminance(first);
  const secondLuminance = luminance(second);
  return (Math.max(firstLuminance, secondLuminance) + 0.05) / (Math.min(firstLuminance, secondLuminance) + 0.05);
}

const focusSelector = ':where(.v2) :is(:focus-visible, .file-picker:has(:focus-visible), .focus-field:has(> :is(input, select):focus-visible), .focus-control:has(:focus-visible))';

describe('v2 contrast', () => {
  it('(#371 AT2) keeps header text above 4.5:1 under the sign-in panel sage decoration', () => {
    const color = palette(false);
    const channels = (hex: string) => hex.slice(1).match(/../g)!.map(channel => parseInt(channel, 16));
    const sage = channels(color('--brand-sage'));
    const background = '#' + channels(color('--brand-primary'))
      .map((channel, index) => Math.round(channel * 0.8 + sage[index] * 0.2).toString(16).padStart(2, '0')).join('');
    expect(contrast(color('--text-on-brand'), background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color('--border-soft'), background)).toBeLessThan(4.5);
  });

  it.each([
    ['Steward badge', '--surface-white', '--status-blue-deep', '--surface-white', '--status-blue', 4.5],
    ['Approved badge', '--surface-white', '--success', '--surface-white', '--status-green', 4.5],
    ['Pending badge', '--surface-white', '--warning-ink', '--surface-white', '--status-orange', 4.5],
    ['selected account filter', '--boreal-birch', '--boreal-forest', '--surface-white', '--status-orange', 4.5],
    ['Fair password label', '--warning-ink', '--surface-white', '--strength-fair', '--surface-white', 4.5],
    ['Good password label', '--brand-primary', '--surface-white', '--accent-gold', '--surface-white', 4.5],
    ['confirmation step number', '--warning-ink', '--accent-surface', '--warning', '--accent-surface', 4.5],
    ['header text on primary green', '--text-on-brand', '--brand-primary', '--brand-sage', '--brand-primary', 4.5],
    ['header text on deep green', '--text-on-brand', '--brand-deep', '--brand-sage', '--brand-deep', 4.5],
    ['tutorial skip text', '--text-muted', '--surface-white', '#9CA3AF', '--surface-white', 4.5],
    ['upload border on white', '--input-border-strong', '--surface-white', '--border-soft', '--surface-white', 3],
    ['upload border on cream', '--input-border-strong', '--page-cream', '--border-soft', '--page-cream', 3],
    ['data quality percentage', '--warning-ink', '--surface-white', '--accent-gold', '--surface-white', 4.5],
  ] as const)('(#371 AT2) fixes %s and detects its previous contrast failure', (_label, foreground, background, previousForeground, previousBackground, minimum) => {
    const color = palette(false);
    const resolve = (value: string) => value.startsWith('--') ? color(value) : value;
    expect(contrast(resolve(foreground), resolve(background))).toBeGreaterThanOrEqual(minimum);
    expect(contrast(resolve(previousForeground), resolve(previousBackground))).toBeLessThan(minimum);
  });

  it('(v2 contrast AT1) replaces every reported honey-only focus treatment', () => {
    for (const filename of [
      '_components/sites/FilterSheet.tsx', '_components/admin/membership/LevelsTab.tsx',
      '_components/admin/membership/FieldsTab.tsx', '_components/people/CustomFields.tsx',
      '_components/people/ProfileEditor.tsx', 'me/EditProfileSheet.tsx',
    ]) {
      const source = readFileSync(join(root, 'app/v2', filename), 'utf8');
      expect(source).toContain('focus-control');
      expect(source).not.toMatch(/(?:outline|shadow)[^\n]*var\(--honey\)/);
      if (filename === 'me/EditProfileSheet.tsx') {
        expect(source).toContain('focus-inset');
        expect(source).not.toContain("style: { outline: 'none' }");
      }
    }
    expect(declarations('.v2 .focus-inset .focus-control :is(input, select, textarea):focus-visible')).toMatchObject({ outline: 'none', 'box-shadow': 'none' });
  });

  it.each([false, true])('(v2 contrast AT2) keeps body and status text above 4.5:1 on its surfaces (night=%s)', night => {
    const color = palette(night);
    const backgrounds = night ? ['--surface', '--bg', '--bg-sunken'] : ['--surface'];
    for (const background of backgrounds) {
      for (const name of ['--ink', '--ink-2', '--st-recent-ink', '--st-due-ink', '--st-overdue-ink', '--st-never-ink', '--clay-ink']) {
        expect(contrast(color(name), color(background))).toBeGreaterThanOrEqual(4.5);
      }
    }
    const source = readFileSync(join(root, 'app/v2/_components/admin/ApiTokensView.tsx'), 'utf8');
    expect(source).toContain('shrink-0 rounded-full border border-[var(--line)] bg-[var(--surface)]');
  });

  it.each([false, true])('(#371 AT2) keeps primary and selected text above 4.5:1 in both themes (night=%s)', night => {
    const color = palette(night);
    for (const background of ['--brand-primary', '--brand-deep']) {
      expect(contrast(color('--surface-white'), color(background))).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(color('--on-accent'), color('--accent'))).toBeGreaterThanOrEqual(4.5);
  });

  it('(#371 AT2) keeps classic dialog placeholders and focus text dark inside the night theme', () => {
    const utility = globals.nodes.find(node => node.type === 'atrule' && node.name === 'utility' && node.params === 'classic-surface');
    expect(utility?.type).toBe('atrule');
    const values: Record<string, string> = {};
    if (utility?.type === 'atrule') utility.walkDecls(declaration => { values[declaration.prop] = declaration.value; });
    const color = palette(true);
    const resolve = (value: string) => value.replace(/var\((--[\w-]+)\)/g, (_match, name: string) => color(name));
    const background = resolve(values['--surface']);
    expect(contrast(resolve(values['--ink']), background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(resolve(values['--ink-2']), background)).toBeGreaterThanOrEqual(4.5);
    expect(values['color-scheme']).toBe('light');
    expect(contrast(color('--ink'), background)).toBeLessThan(4.5);
    expect(contrast(color('--ink-2'), background)).toBeLessThan(4.5);
  });

  it('(v2 contrast AT2) detects the old token badge failures on birch-2', () => {
    const color = palette(false);
    for (const name of ['--st-due-ink', '--clay-ink']) {
      expect(contrast(color(name), color('--bg-sunken'))).toBeLessThan(4.5);
    }
  });

  it('(v2 contrast AT1) gives access fields and floating map controls sufficient border contrast', () => {
    const color = palette(false);
    expect(contrast(color('--input-border-strong'), '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast(color('--sage'), color('--canopy'))).toBeGreaterThanOrEqual(3);
    const access = readFileSync(join(root, 'app/access-request/AccessRequestClient.tsx'), 'utf8');
    expect(access).toContain("invalid ? 'border-error' : 'border-input-border-strong'");
    const query = readFileSync(join(root, 'app/v2/_components/sites/QueryBar.tsx'), 'utf8');
    expect(query).toContain("'--line': 'var(--sage)'");
    expect(query).not.toContain('rgba(169, 191, 163, 0.28)');
  });

  it('(371 AT2) keeps primary, hover and selected text above 4.5:1 and detects the old orange failure', () => {
    const color = palette(false);
    for (const name of ['--brand-primary', '--brand-deep']) {
      expect(contrast('#ffffff', color(name))).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(color('--birch'), color('--forest'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', color('--accent-gold'))).toBeLessThan(4.5);
  });

  it.each([false, true])('(#371 AT2) gives green buttons a visible boundary on dark surfaces (night=%s)', night => {
    const color = palette(night);
    const border = color('--boreal-birch');
    for (const background of ['--canopy', '--forest', '--forest-2']) {
      expect(contrast(border, color(background))).toBeGreaterThanOrEqual(3);
      expect(contrast(color('--brand-primary'), color(background))).toBeLessThan(3);
    }
    expect(contrast(border, color('--brand-primary'))).toBeGreaterThanOrEqual(3);

    const flows = readFileSync(join(root, 'app/v2/_components/flows/ui.tsx'), 'utf8');
    expect(flows).toContain("const primaryButton = 'press primary-action py-0'");
    expect(flows).toContain('onDark: `${primaryButton} rounded-full border-2 border-boreal-birch`');
    expect(declarations(".v2[data-theme='night'] .primary-action").border).toBe('2px solid var(--boreal-birch)');
    const site = readFileSync(join(root, 'app/v2/sites/[slug]/page.tsx'), 'utf8');
    expect(site).toMatch(/btn\.onDark[^\n]*\n\s*>\s*Try again/);
    expect(site).toMatch(/btn\.onDark[^\n]*\n\s*>\s*<ClipboardPen[^\n]*\n\s*Start inspection/);
    for (const filename of [
      'sites/[slug]/inspect/Steps.tsx', 'photos/page.tsx',
      '_components/admin/AdminSiteTools.tsx', '_components/admin/people/BulkBar.tsx',
    ]) {
      expect(readFileSync(join(root, 'app/v2', filename), 'utf8')).toMatch(/btn\.onDark\b/);
    }
  });

  it.each([false, true])('(v2 contrast AT1) keeps a ring band above 3:1 on every palette background (night=%s)', night => {
    const color = palette(night);
    const backgrounds = Object.keys(declarations('.v2')).map(name => color(name)).filter(value => /^#[\da-f]{6}$/i.test(value));
    backgrounds.push(color('--bg-sunken'), color('--surface'));
    for (const background of backgrounds) {
      expect(Math.max(contrast(color('--focus-ring'), background), contrast(color('--focus-ring-inner'), background))).toBeGreaterThanOrEqual(3);
    }
    // A pair above 9:1 has at least one band above 3:1 on any solid background.
    expect(contrast(color('--focus-ring'), color('--focus-ring-inner'))).toBeGreaterThan(9);
    expect(declarations(focusSelector)).toMatchObject({
      outline: '2px solid var(--focus-ring)',
      'outline-offset': '2px',
      '--focus-band-shadow': '0 0 0 2px var(--focus-ring-inner)',
    });
    expect(declarations('.v2 :is(.cv-row, .focus-inset) :is(:focus-visible, .focus-control:has(:focus-visible))')).toMatchObject({
      'outline-offset': '-4px',
      '--focus-band-shadow': 'inset 0 0 0 2px var(--focus-ring-inner)',
    });
    forest.walkDecls('--focus-ring', declaration => {
      expect(declaration.parent).toHaveProperty('selector', '.v2');
    });
  });

  it('(#368 AT1) keeps Tailwind shadows when it draws the focus band', () => {
    const ring = declarations(focusSelector);
    expect(ring['box-shadow'].replace(/\s+/g, ' ').trim()).toBe(
      'var(--focus-band-shadow), var(--tw-inset-shadow, 0 0 #0000), var(--tw-inset-ring-shadow, 0 0 #0000), ' +
      'var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow, 0 0 #0000)',
    );
    const inset = declarations('.v2 :is(.cv-row, .focus-inset) :is(:focus-visible, .focus-control:has(:focus-visible))');
    expect(inset).not.toHaveProperty('box-shadow');
  });

  it('(v2 contrast AT1) detects the old honey ring failure on light backgrounds', () => {
    const color = palette(false);
    for (const background of ['--surface', '--bg']) {
      expect(contrast(color('--honey'), color(background))).toBeLessThan(3);
    }
  });

  it('(v2 contrast AT1) keeps both admin-toolbar ring bands inside the button at scroll edges', () => {
    const ring = declarations('.v2 :is(.cv-row, .focus-inset) :is(:focus-visible, .focus-control:has(:focus-visible))');
    const outlineWidth = parseFloat(declarations(focusSelector).outline);
    const outlineOffset = parseFloat(ring['outline-offset']);
    expect(outlineWidth + outlineOffset).toBeLessThanOrEqual(0);
    expect(ring['--focus-band-shadow']).toBe('inset 0 0 0 2px var(--focus-ring-inner)');
    expect(outlineWidth + 2).toBeLessThanOrEqual(-outlineOffset);
    const source = readFileSync(join(root, 'app/v2/_components/admin/AdminSitesBar.tsx'), 'utf8');
    expect(source).toMatch(/role="toolbar" aria-label="Admin" className="focus-inset [^"]*overflow-x-auto/);
    // The old positive offset puts part of the ring outside a scroll container.
    expect(outlineWidth + parseFloat(declarations(focusSelector)['outline-offset'])).toBeGreaterThan(0);
  });

  it('(v2 contrast AT1) uses one ring on composite fields and removes local honey search overrides', () => {
    expect(declarations('.v2 .focus-field > :is(input, select):focus-visible')).toMatchObject({
      outline: 'none',
      'box-shadow': 'none',
    });
    for (const filename of ['flows/ui.tsx', 'sites/QueryBar.tsx', 'sites/FilterSheet.tsx', 'sites/SitesList.tsx']) {
      const source = readFileSync(join(root, 'app/v2/_components', filename), 'utf8');
      expect(source).not.toContain('focus-within:outline-[var(--honey)]');
      expect(source).not.toContain("style={{ outline: 'none' }}");
      expect(source).toContain('focus-field');
    }
  });

  it.each([false, true])('(v2 contrast AT2) keeps placeholders above 4.5:1 on fields (night=%s)', night => {
    const color = palette(night);
    const placeholder = declarations('.v2 input::placeholder,\n.v2 textarea::placeholder');
    expect(placeholder.color).toBe('var(--ink-2)');
    expect(placeholder.opacity).toBe('1');
    for (const background of ['--bg', '--bg-sunken', '--surface']) {
      expect(contrast(color('--ink-2'), color(background))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('(v2 contrast AT2) detects the old lichen placeholder failure', () => {
    const color = palette(false);
    expect(contrast(color('--lichen'), color('--surface'))).toBeLessThan(4.5);
  });

  it.each([false, true])('(v2 contrast AT1) keeps input and card borders above 3:1 (night=%s)', night => {
    const color = palette(night);
    for (const background of ['--bg', '--bg-sunken', '--surface']) {
      expect(contrast(color('--line'), color(background))).toBeGreaterThanOrEqual(3);
    }
  });

  it('(v2 contrast AT1) detects the old bark border failure', () => {
    const color = palette(false);
    expect(contrast(color('--bark'), color('--surface'))).toBeLessThan(3);
  });

  it('(#371 AT3) documents the H4 primary and selected styles in section 5.2', () => {
    const documentation = readFileSync(join(root, '../docs/ui-design.md'), 'utf8');
    const section = documentation.split('### 5.2 Heuristics')[1]?.split('####')[0];
    const rows = section?.split('\n').filter(row => row.startsWith('| H4: Consistency and standards |'));
    expect(rows).toHaveLength(1);
    expect(rows?.[0]).toContain('shared green `primary-action` style (#371)');
    expect(rows?.[0]).toContain('account choices and view toggles use `choice-selected`');

    const matrix = readFileSync(join(root, '../docs/traceability-matrix.md'), 'utf8');
    expect(matrix).toMatch(/^\| #371 \| AT3 \|.*`__tests__\/app\/v2\/focusRing\.test\.ts`/m);
  });

  it('(v2 contrast AT4) records the new pairs and computed ratios in section 5.3', () => {
    const documentation = readFileSync(join(root, '../docs/ui-design.md'), 'utf8');
    const table = documentation.split('### 5.3 Contrast')[1].split('### 5.4')[0];
    const color = palette(false);
    expect(table).toContain('#788477');
    const darkButton = table.split('\n').find(row => row.includes('Primary button border on dark surfaces'));
    for (const background of ['--canopy', '--forest', '--forest-2']) {
      expect(darkButton).toContain(contrast(color('--boreal-birch'), color(background)).toFixed(2));
    }
    for (const name of ['--line', '--ink-2', '--focus-ring']) {
      expect(table).toContain(contrast(color(name), color('--surface')).toFixed(2));
    }
    expect(table).not.toMatch(/\| (lichen.*Placeholders|honey.*Focus outline on light|bark.*Input and card borders)/);
  });
});
