/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

it('links each closed PoC story to its own browser test task (#416)', () => {
  const plan = readFileSync(resolve(__dirname, '../../../../docs/project-management.md'), 'utf8');
  const tracking = plan.split('#### PoC browser test tasks')[1] ?? '';
  const storyIssues = [388, 389, 390, 396, 397, 398, 399];
  const taskIssues: number[] = [];
  const rows = tracking.split('\n').filter((line) => line.startsWith('| US '));

  for (const storyIssue of storyIssues) {
    const row = rows.find((line) => line.includes(`issues/${storyIssue})`));
    expect(row).toBeDefined();
    const links = [...row!.matchAll(/\/issues\/(\d+)\)/g)].map((match) => Number(match[1]));
    expect(links).toHaveLength(2);
    taskIssues.push(links[1]);
  }

  expect(new Set(taskIssues).size).toBe(storyIssues.length);
  expect(taskIssues.filter((number) => number === 416 || storyIssues.includes(number))).toEqual([]);
});
