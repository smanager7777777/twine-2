// Конструктор СИГНАЛЫ (КН-12): общие рамки и виды экрана, на которых стоят каталог, образцы и новая игра. Лежат в стилях самой
// истории: их видно и правится в «Оформлении». В чужой истории какой-то рамки нет — правило добавляется вместе с деталью.

import {CssRule, topLevelRules} from '../../../src/util/signaly/signaly-css';

export const baseCss = `.t-head { font-size: 1.3em; letter-spacing: 0.08em; text-align: center; margin-bottom: 0.6em; }
.t-mid { text-align: center; font-size: 1.7em; line-height: 1.5; padding-top: 5em; }
.t-small { font-size: 0.55em; }
.t-box { border: 1px solid; padding: 0.8em 1em; margin: 0.8em 0; }
.t-foot { margin-top: 1.2em; text-align: center; }
html.sg-top-on .t-foot { background: var(--t-bg, #000); bottom: calc(-1 * var(--sg-win-padding, 20px)); padding: 0.3em 0; position: sticky; z-index: 5; }
.t-room { display: flow-root; line-height: 1.45; }
.t-room:has(.t-find img) .t-photo:not(.t-find) { display: none; }
.t-photo { float: left; margin: 0 24px 0.6em 0; width: 480px; }
.t-photo:not(:has(img)) { display: none; }
.t-photo img { display: block; max-height: 32vh; max-width: 100%; object-fit: contain; }
.t-about { line-height: 1.45; }
.t-now { clear: both; padding-top: 0.6em; }
.t-more { line-height: 1.45; padding-top: 0.6em; }
.t-two { columns: 2; column-gap: 28px; }
.t-cols { display: flex; gap: 28px; line-height: 1.45; }
.t-cols > div { flex: 1 1 0; min-width: 0; }
.t-list a { display: inline-block; margin: 0.2em 0; }
.t-say { font-size: 1.15em; line-height: 1.5; margin: 0 auto; max-width: 48em; }
.t-code { font-size: 1.7em; letter-spacing: 0.12em; white-space: nowrap; }
.t-field { align-items: center; display: flex; gap: 0.6em; margin-top: 1em; white-space: nowrap; }
.t-field br { display: none; }
.t-titles { line-height: 1.9; text-align: center; }
.t-note { font-size: 0.6em; margin-top: 1em; opacity: 0.6; }
.t-sign { font-size: 6em; line-height: 1.1; text-align: center; }
.t-in { animation: t-in 1.2s forwards; opacity: 0; }
@keyframes t-in { to { opacity: 1; } }
.t-blink { animation: t-blink 2.4s infinite; }
@keyframes t-blink { 50% { opacity: 0.35; } }
.sg-video-text { font-size: 0.85em; margin: 0 auto; max-width: 46em; text-align: left; }
html[data-tags~="t-red"] #passages { --t-bg: #2a0000; background: #2a0000; border-color: #ff3030; box-shadow: 0 0 20px #ff3030; color: #ff6060; }
html[data-tags~="t-red"] #passages a { color: #ffb0b0; }
html[data-tags~="t-blue"] #passages { --t-bg: #04123c; background: #04123c; border-color: #6f9bff; box-shadow: 0 0 20px #6f9bff; color: #dfe8ff; }
html[data-tags~="t-blue"] #passages a { color: #ffffff; }
html[data-tags~="t-black"] #passages { background: #000; }
html[data-tags~="t-void"], html[data-tags~="t-void"] body { background: #000 !important; }
html[data-tags~="t-void"] #passages { border-color: transparent; box-shadow: none; }
html[data-tags~="t-void"] #sg-ticker { visibility: hidden; }
`;

/** Общее для любой новой игры: кнопки-ссылки, плитки, окно-сообщение, место окна терминала. */
export const frameCss = `#passages a { color: #8dffb0; border-bottom: 1px dotted currentColor; }
#passages a:hover { background: #00cc00; color: #000; }
#passages .sg-bridge button.sg-bridge-tile { line-height: 1.25; min-height: 2.35em; padding: 0.2em 0.7em; }
#passages .sg-bridge .sg-bridge-tiles { gap: 0.45em; }
#ui-dialog.open { display: flex !important; flex-direction: column; }
#ui-dialog-titlebar { flex: 0 0 auto; }
#ui-dialog-body { flex: 0 1 auto; height: auto; min-height: 0; overflow: auto; }
.sg-hack .sg-hack-bottom { align-items: flex-start; flex-flow: row wrap; gap: 0.6em 2em; justify-content: center; }
#ui-bar, #ui-bar-tray { display: none; }
#story { margin: 0 !important; }
`;

const names = (text: string) => new Set([...text.matchAll(/\bclass="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/)).filter(Boolean));
/** Чьё это правило: класс рамки, метка экрана или имя движения. */
const ownerOf = (r: CssRule) => (r.at ? /^@keyframes ([\w-]+)/.exec(r.at)?.[1] : /data-tags~="([\w-]+)"/.exec(r.selector)?.[1] ?? /\.(t-[\w-]+|sg-video-text)/.exec(r.selector)?.[1]) ?? '';

/** Какие из общих рамок и видов стоят в тексте (и метках) и есть ли на них правила: чего нет — добавить. */
export function withBase(css: string, text: string, tags: string[] = []): string {
	const wanted = new Set([...names(text), ...tags]);
	const has = new Set(topLevelRules(css).map(ownerOf));
	const missing = topLevelRules(baseCss).filter(r => wanted.has(ownerOf(r)) && !has.has(ownerOf(r)));

	return missing.length ? `${css.replace(/\s+$/, '')}\n${missing.map(r => baseCss.slice(r.from, r.to)).join('\n')}\n` : css;
}
