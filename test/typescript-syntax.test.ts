import { build } from 'esbuild';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import inlineFunctions from '../src/esbuild';

let directory: string;
beforeEach(() => {
	directory = fs.mkdtempSync(path.join(tmpdir(), 'typescript-syntax-'));
});
afterEach(() => fs.rmSync(directory, { recursive: true, force: true }));

/** Bundles a project, starting at its first file, and returns the code. */
async function bundle(files: Record<string, string>) {
	for (const [name, source] of Object.entries(files)) {
		fs.writeFileSync(path.join(directory, name), source);
	}
	const result = await build({
		entryPoints: [path.join(directory, Object.keys(files)[0])],
		bundle: true,
		write: false,
		format: 'esm',
		jsx: 'preserve',
		plugins: [inlineFunctions({ cwd: directory, include: ['**/*.{ts,tsx}'] })],
	});
	return result.outputFiles[0].text;
}

describe('TypeScript syntax', () => {
	it('inlines in a .ts file with a generic arrow function', async () => {
		const code = await bundle({
			'main.ts': `import { double } from './double';
export const first = <T>(items: T[]): T => items[0];
export const run = (n: number) => double(n);`,
			'double.ts': 'export /* @inline */ function double(x: number) { return x * 2; }',
		});
		expect(code).not.toMatch(/double\(/);
		expect(code).toContain('first');
	});

	it('inlines a function from a .ts file with a generic arrow function', async () => {
		const code = await bundle({
			'main.ts': `import { double } from './double';
export const run = (n: number) => double(n);`,
			'double.ts': `export const first = <T>(items: T[]): T => items[0];
export /* @inline */ function double(x: number) { return x * 2; }`,
		});
		expect(code).not.toMatch(/double\(/);
	});

	it('inlines in a .tsx file with JSX', async () => {
		const code = await bundle({
			'main.tsx': `import { double } from './double';
export const View = ({ n }: { n: number }) => <p>{double(n)}</p>;`,
			'double.ts': 'export /* @inline */ function double(x: number) { return x * 2; }',
		});
		expect(code).not.toMatch(/double\(/);
		expect(code).toContain('<p>');
	});
});
