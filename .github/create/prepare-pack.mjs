// Make packages/runtime/package.json installable from a tarball: pin workspace: refs
// to the referenced package's exact version, and drop devDependencies (consumers never install them).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const pkgPath = process.argv[2];
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const versions = {};
for (const dir of ['packages', 'packages/integrations', 'scripts']) {
	for (const d of existsSync(dir) ? readdirSync(dir) : []) {
		const p = join(dir, d, 'package.json');
		if (existsSync(p)) {
			const j = JSON.parse(readFileSync(p, 'utf8'));
			versions[j.name] = j.version;
		}
	}
}
delete pkg.devDependencies;
for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
	for (const [name, range] of Object.entries(pkg[field] ?? {})) {
		if (!range.startsWith('workspace:')) continue;
		if (!versions[name]) throw new Error(`no workspace version for ${name}`);
		pkg[field][name] = versions[name];
		console.log(`rewrote ${field}.${name}: ${range} -> ${versions[name]}`);
	}
}
writeFileSync(pkgPath, JSON.stringify(pkg, null, '\t') + '\n');
