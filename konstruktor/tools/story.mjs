// История без окон — тем же кодом, что в программе: собрать, принять файл автора, отличия словами. Команды — в story-cli.ts.
import path from 'path';
import {fileURLToPath} from 'url';
import {runTs} from './run-ts.mjs';

process.env.KONSTRUKTOR_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
await runTs('story-cli.ts', process.argv.slice(2));
