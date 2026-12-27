import { parse } from '@babel/parser';

/**
 * Parses a module as TypeScript. A .ts file cannot hold JSX, and with JSX on the type
 * parameters of a generic arrow function read as a tag.
 */
export function parseSource(code: string, filename: string) {
	return parse(code, {
		sourceType: 'module',
		plugins: filename.endsWith('.ts') ? ['typescript'] : ['typescript', 'jsx'],
		sourceFilename: filename,
	});
}
