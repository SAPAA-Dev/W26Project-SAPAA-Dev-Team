import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import postcss, { type Container, type Declaration } from 'postcss';
import tailwind from '@tailwindcss/postcss';
import ts from 'typescript';
import React from 'react';
import { render } from '@testing-library/react';
import Joyride from 'react-joyride';
import { readCssColor } from '@/lib/styles';
import TutorialOverlay from '@/components/TutorialOverlay';

jest.mock('react-joyride', () => ({
  __esModule: true,
  ...jest.requireActual('react-joyride'),
  default: jest.fn(() => null),
}));

const root = path.resolve(__dirname, '../..');
const stylesheet = readFileSync(path.join(root, 'app/globals.css'), 'utf8');
const forest = postcss.parse(readFileSync(path.join(root, 'app/v2/forest.css'), 'utf8'));
const globals = postcss.parse(stylesheet);
const tokens: Record<string, string> = {};
globals.walkRules(':root', rule => {
  rule.walkDecls(declaration => { tokens[declaration.prop] = declaration.value; });
});

function resolveValue(value: string): string {
  return value.replace(/var\((--[\w-]+)\)/g, (match, name: string) =>
    tokens[name] ? resolveValue(tokens[name]) : match).toLowerCase();
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(filename) : filename.endsWith('.tsx') ? [filename] : [];
  });
}

function sourceStrings(filename: string): string[] {
  const source = ts.createSourceFile(filename, readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const strings: string[] = [];
  function visit(node: ts.Node) {
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      strings.push(node.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return strings;
}

function inlineColours(strings: string[]): string[] {
  return strings.flatMap(text => [...text.matchAll(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b/gi)]
    .map(match => match[0].toLowerCase()));
}

function repeatedColours(strings: string[]): string[] {
  const counts = new Map<string, number>();
  for (const colour of inlineColours(strings)) {
    counts.set(colour, (counts.get(colour) ?? 0) + 1);
  }
  return [...counts].filter(([, count]) => count > 1).map(([colour]) => colour);
}

function declarations(container: Container): Record<string, string> {
  const result: Record<string, string> = {};
  container.walkDecls((declaration: Declaration) => {
    const conditions: string[] = [];
    let parent = declaration.parent;
    while (parent && parent !== container) {
      if (parent.type === 'atrule') conditions.unshift(`@${parent.name} ${parent.params}`);
      if (parent.type === 'rule') conditions.unshift(parent.selector);
      parent = parent.parent?.type === 'document' ? undefined : parent.parent;
    }
    result[[...conditions, declaration.prop].join('|')] = resolveValue(declaration.value);
  });
  return result;
}

describe('TA #380 colour tokens', () => {
  it('(#380 AT1) defines the existing palette once and exposes it in Tailwind', () => {
    expect(tokens).toMatchSnapshot();
    const theme: Record<string, string> = {};
    globals.walkAtRules('theme', rule => {
      rule.walkDecls(declaration => { theme[declaration.prop] = declaration.value; });
    });
    for (const name of Object.keys(tokens).filter(name => !['--background', '--foreground'].includes(name))) {
      expect(theme[`--color-${name.slice(2)}`]).toBe(`var(${name})`);
    }
    forest.walkRules('.v2', rule => {
      rule.walkDecls(declaration => {
        if (declaration.value.includes('--boreal-')) {
          expect(resolveValue(declaration.value)).toMatch(/^#[\da-f]{6}$/);
        }
      });
    });
    expect(repeatedColours(Object.values(tokens))).toEqual([]);
  });

  it('(#380 AT1) reports a missing drawing token instead of passing an invalid colour', () => {
    expect(readCssColor('--brand-primary')).toBe(tokens['--brand-primary']);
    expect(() => readCssColor('--missing-colour')).toThrow('Missing colour token');
  });

  it('(#380 AT3) keeps the v2 light and night colour pairs', () => {
    const light = { ...tokens };
    const night = { ...tokens };
    const colours = new Set<string>();
    forest.walkRules('.v2', rule => {
      rule.walkDecls(declaration => {
        if (declaration.prop.startsWith('--')) {
          light[declaration.prop] = declaration.value;
          night[declaration.prop] = declaration.value;
          if (declaration.value.startsWith('var(--') || declaration.value.startsWith('#')) colours.add(declaration.prop);
        }
      });
    });
    forest.walkRules(".v2[data-theme='night']", rule => {
      rule.walkDecls(declaration => { night[declaration.prop] = declaration.value; });
    });
    function resolvedPalette(palette: Record<string, string>) {
      function resolve(value: string): string {
        return value.replace(/var\((--[\w-]+)\)/g, (match, name: string) => palette[name] ? resolve(palette[name]) : match);
      }
      return Object.fromEntries([...colours].map(name => [name, resolve(palette[name])]));
    }
    expect({ light: resolvedPalette(light), night: resolvedPalette(night) }).toMatchSnapshot();
  });

  it('(#380 AT2) uses tokens for repeated colours and permits one-time inline colours', () => {
    const strings = ['app', 'components'].flatMap(directory => sourceFiles(path.join(root, directory))).flatMap(sourceStrings);
    expect(repeatedColours(strings)).toEqual([]);
    expect(strings.some(text => text.includes('bg-brand-primary'))).toBe(true);
  });

  it('(#380 AT2) detects repeated colours with different letter case', () => {
    expect(repeatedColours(['text-[#356B43]', 'var(--brand-primary)', '#356b43', '#D97706'])).toEqual(['#356b43']);
    expect(repeatedColours(['#D97706', '#a7a08b'])).toEqual([]);
  });

  it('(#380 AT3; 371 AT1) compiles token styles and the shared green primary and selected styles', async () => {
    const colours = Object.entries(tokens).filter(([, value]) => value.startsWith('#'));
    const cases: [string, string][] = colours.flatMap(([name, value]) => {
      const token = name.slice(2);
      return ['bg', 'text', 'border', 'from', 'via', 'to', 'ring', 'outline', 'fill'].flatMap(prefix => [
        [`${prefix}-[${value}]`, `${prefix}-${token}`] as [string, string],
        [`hover:${prefix}-[${value}]/20`, `hover:${prefix}-${token}/20`] as [string, string],
      ]);
    });
    cases.push(
      ['bg-gradient-to-br from-[#F7F2EA] via-[#E4EBE4] to-[#F7F2EA]', 'classic-page-gradient'],
      ['bg-gradient-to-r from-[#254431] to-[#356B43]', 'classic-header-gradient'],
      ['inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-base font-bold text-white transition-colors hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50', 'classic-action-gradient'],
      ['bg-gradient-to-br from-[#356B43] to-[#254431]', 'classic-icon-gradient'],
      ['primary-action', 'classic-action-gradient'],
      ['border-boreal-forest bg-boreal-forest text-boreal-birch', 'choice-selected'],
      ['focus:outline-none focus:ring-2 focus:ring-[#356B43]', 'classic-field-focus'],
    );
    const comparisons = cases.map(([before, after], index) =>
      `.before-${index} { @apply ${before}; } .after-${index} { @apply ${after}; }`).join('\n');
    const output = await postcss([tailwind()]).process(`${stylesheet}\n${comparisons}`, { from: path.join(root, 'app/globals.css') });
    const rules = new Map<string, Record<string, string>>();
    output.root.walkRules(rule => {
      const match = rule.selector.match(/^(\.(?:before|after)-\d+)(.*)$/);
      if (match) {
        const existing = rules.get(match[1]) ?? {};
        for (const [property, value] of Object.entries(declarations(rule))) {
          existing[`${match[2]}|${property}`] = value;
        }
        rules.set(match[1], existing);
      }
    });
    cases.forEach(([before, after], index) => {
      expect({ before, styles: rules.get(`.before-${index}`) }).toEqual({ before, styles: rules.get(`.after-${index}`) });
      expect(rules.has(`.after-${index}`)).toBe(true);
      expect(after).not.toBe(before);
    });
  }, 30000);

  it('(#380 AT3) detects a change to a gradient or focus ring', () => {
    const before = postcss.parse('.control { --tw-gradient-from: #356B43; &:focus { --tw-ring-color: #356B43; } }').first as Container;
    const after = postcss.parse('.control { --tw-gradient-from: var(--brand-primary); &:focus { --tw-ring-color: var(--error); } }').first as Container;
    expect(declarations(before)).not.toEqual(declarations(after));
  });

  it('(#380 AT3) reads changed drawing colours from CSS at each call', () => {
    const original = document.documentElement.style.getPropertyValue('--brand-primary');
    try {
      document.documentElement.style.setProperty('--brand-primary', '#123456');
      expect(readCssColor('--brand-primary')).toBe('#123456');
    } finally {
      if (original) document.documentElement.style.setProperty('--brand-primary', original);
      else document.documentElement.style.removeProperty('--brand-primary');
    }
  });

  it('(#380 AT3) gives the tutorial a hex colour for its beacon', () => {
    render(React.createElement(TutorialOverlay, {
      steps: [], tutorialKey: 'tokens', userId: null, forceRun: true,
    }));
    const props = jest.mocked(Joyride).mock.calls.at(-1)?.[0];
    expect(props?.styles?.options?.primaryColor).toBe(tokens['--brand-primary']);
    expect(props?.styles?.options?.primaryColor).not.toContain('var(');
  });
});
