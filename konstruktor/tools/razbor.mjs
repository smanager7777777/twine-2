// Разбор «что осталось кодом»: собирает razbor-cli.ts и запускает. node konstruktor/tools/razbor.mjs <файл.twee> [--full] [--screens]
import {runTs} from './run-ts.mjs';

await runTs('razbor-cli.ts', process.argv.slice(2));
