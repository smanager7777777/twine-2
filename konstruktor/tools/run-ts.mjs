// Запуск .ts из папки tools: сборка в один файл (rolldown — уже есть вместе с vite) и node.
import {spawnSync} from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {rolldown} from 'rolldown';

const here = path.dirname(new URL(import.meta.url).pathname);

export async function buildTs(name) {
	const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'konstruktor-')), name.replace(/\.ts$/, '.cjs'));
	const bundle = await rolldown({input: path.join(here, name), platform: 'node', logLevel: 'silent'});

	await bundle.write({file: out, format: 'cjs'});
	return out;
}

export async function runTs(name, args) {
	const out = await buildTs(name);
	const r = spawnSync(process.execPath, [out, ...args], {stdio: 'inherit'});

	fs.rmSync(path.dirname(out), {recursive: true, force: true});
	process.exitCode = r.status ?? 1;
}
