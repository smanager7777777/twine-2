// Конструктор СИГНАЛЫ (КН-10): «Собрать игру» — терминал и пакет для телефонов в выбранную папку. Сначала короткая проверка
// словами, потом сборка, потом — что получилось и куда положить. Собирает model/assemble.ts — та же, что у зеркала.

import * as React from 'react';
import {loadAppLogic} from '../../src/dialogs/signaly-busy/signaly-app-logic';
import {makeReverseCopies} from '../../src/dialogs/signaly-reverse-copies';
import {makeSstvImages} from '../../src/dialogs/signaly-sstv-images';
import type {TwineElectronWindow} from '../../src/electron/shared';
import {Story, updatePassage, useStoriesContext} from '../../src/store/stories';
import {formatWithNameAndVersion, loadFormatProperties, useStoryFormatsContext} from '../../src/store/story-formats';
import {useGameFolder} from '../../src/store/use-game-folder';
import {storyFromTwee} from '../../src/util/twee';
import {settingsPassageOf} from '../../src/util/signaly/signaly-app';
import {musicTag, readMusic} from '../../src/util/signaly/signaly-music';
import {radioTag, readRadios} from '../../src/util/signaly/signaly-radio';
import {needsReverse} from '../../src/util/signaly/signaly-reverse';
import {needsSstv, sstvTag} from '../../src/util/signaly/signaly-sstv-store';
import {bridge} from './bridge';
import {CheckLists, useGameCheck} from './check-view';
import {CardPage} from './library';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {assemble, GameLogic, nextVersion} from './model/assemble';
import type {Place, UseIndex} from './model/uses';
import type {Project} from './project';

const twine = () => (window as TwineElectronWindow).twineElectron!;

/** Что помнит программа о последней сборке: собрано то же самое — номер пакета прежний. */
interface Last {
	folder?: string;
	/** И пакеты «до игры». */
	intro?: boolean;
	/** Своя папка вместо папки игры. */
	other?: boolean;
	stamp?: string;
}
const lastKey = (story: Story) => `konstruktor-build-${story.ifid}`;
const readLast = (story: Story): Last => {
	try {
		return JSON.parse(localStorage.getItem(lastKey(story)) ?? '{}');
	} catch {
		return {};
	}
};

const digest = async (text: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(x => x.toString(16).padStart(2, '0')).join('');

interface Done {
	html: string;
	pack: string;
	/** Чем входят: мастерский код и коды персонажей. */
	keys: {master: string; people: Array<{login: string; name: string}>};
	version: number;
	put: number;
	copied?: {copied: number; same: number};
	folder: string;
	notes: string[];
	intro: number;
	retired: number;
	at: string;
}

const nameOf = (path: string) => path.split(/[\\/]/).pop()!;

export const BuildView: React.FC<{flush: () => void; ix: UseIndex; onOpen: (place: Place) => void; onPrint: () => void; project: Project}> = ({flush, ix, onOpen, onPrint, project}) => {
	const story = project.story!;
	const {dispatch} = useStoriesContext();
	const {dispatch: formatsDispatch, formats} = useStoryFormatsContext();
	const {chooseGameFolder, gameFolder} = useGameFolder();
	const home = gameFolder(story.id);
	const [last, setLast] = React.useState(() => readLast(story));
	const {check} = useGameCheck(story, home, ix);
	const [busy, setBusy] = React.useState('');
	const [error, setError] = React.useState('');
	const [done, setDone] = React.useState<Done>();
	const other = !!last.other;
	const target = other ? last.folder : home;
	const latest = React.useRef(story);

	latest.current = story;
	const remember = (patch: Last) => {
		const next = {...readLast(story), ...patch};

		localStorage.setItem(lastKey(story), JSON.stringify(next));
		setLast(next);
	};

	/* ----- Сборка ----- */

	async function build() {
		setError('');
		setDone(undefined);
		setBusy('Готовлю…');
		flush();
		// Недописанное в формах успевает дойти до истории.
		await new Promise(r => setTimeout(r, 80));
		try {
			let now = latest.current;
			const put = (id: string, text: string) => {
				const passage = now.passages.find(p => p.id === id)!;

				if (passage.text !== text) {
					dispatch(updatePassage(now, passage, {text}));
					now = {...now, passages: now.passages.map(p => (p.id === id ? {...p, text} : p))};
				}
			};
			const radios = now.passages.filter(p => p.tags.includes(radioTag)).flatMap(p => readRadios(p.text));
			const music = now.passages.find(p => p.tags.includes(musicTag));
			const notes: string[] = [];

			// Записи задом наперёд и картинки декодера — как при «Сохранить» в «Музыке»: их ждёт радио терминала.
			if (home && music) {
				const catalog = readMusic(music.text);

				if (needsReverse(radios)) {
					const r = await makeReverseCopies(home, catalog, (n, of) => of && setBusy(`Записи задом наперёд: ${n} из ${of}…`));

					r.failed.length && notes.push(`Не развернулись задом наперёд: ${r.failed.map(nameOf).join(', ')}.`);
				}

				const own = now.passages.find(p => p.tags.includes(sstvTag));

				if (own && needsSstv(radios)) {
					const r = await makeSstvImages(home, catalog, own.text, (n, of) => of && setBusy(`Картинки для радио с декодером: ${n} из ${of}…`));

					r.failed.length && notes.push(`Не разобрались картинки в записях: ${r.failed.map(nameOf).join(', ')}.`);
					// Папка без этих записей картинок не отменяет: они придут вместе с файлами.
					r.text !== undefined && r.files && put(own.id, r.text);
				}
			}

			setBusy('Собираю терминал и пакет для телефонов…');

			const [logic, properties, appFiles, audio] = await Promise.all([
				loadAppLogic(),
				loadFormatProperties(formatWithNameAndVersion(formats, now.storyFormat, now.storyFormatVersion))(formatsDispatch),
				home ? twine().signalyListAppFiles(home) : [],
				home ? twine().signalyListMedia(home, 'audio') : undefined
			]);

			if (!properties) {
				throw new Error('Не загрузился формат истории.');
			}

			const read = async (path: string) => (home ? twine().signalyReadMedia(home, path).catch(() => undefined) : undefined);
			// Из того же текста, что уходит в файл: зеркало из этого файла соберёт то же самое, байт в байт.
			const make = () => assemble({appFiles, audio, format: properties.source, intro: !!last.intro, logic: logic as unknown as GameLogic, read, story: storyFromTwee(project.text(now))});
			let made = await make();

			// Телефоны узнают новый пакет по номеру: поменялось — номер на один больше.
			if ((await digest(made.content)) !== readLast(story).stamp) {
				const settings = settingsPassageOf(now.passages);

				if (settings) {
					put(settings.id, nextVersion(settings.text));
					made = await make();
				}
			}
			if (!target) {
				throw new Error('Выберите папку.');
			}

			const [html, pack] = await bridge().writeGame(target, [{data: made.html, name: made.htmlName}, {data: made.pack, name: made.packName}, ...made.intro]);
			// Пакет уже записан: прежний, который занят другой программой, сборке не помеха.
			const retired = await bridge()
				.retirePacks(target, made.packName)
				.catch(() => {
					notes.push('Прежний пакет не убрался в подпапку: он открыт другой программой. Удалите его сами.');
					return 0;
				});
			let copied: Done['copied'];

			if (other && home) {
				setBusy('Копирую картинки, звуки и видео…');
				copied = await bridge().copyMedia(home, target);
			}
			remember({stamp: await digest(made.content)});
			setDone({
				at: new Date().toLocaleTimeString('ru', {hour: '2-digit', minute: '2-digit'}),
				copied,
				folder: target,
				html,
				intro: made.intro.length,
				keys: {
					master: String(made.game.masterCode ?? ''),
					people: (Array.isArray(made.game.accounts) ? made.game.accounts : []).map((a: AppGame) => ({login: String(a.login ?? ''), name: String(a.name || 'Без имени')})).filter((a: {login: string}) => a.login)
				},
				notes: [...notes, ...made.problems],
				pack,
				put: made.put,
				retired,
				version: Number(made.game.version) || 0
			});
		} catch (e) {
			setError(`Не собралось: ${(e as Error).message}`);
		} finally {
			setBusy('');
		}
	}

	const chooseOther = async () => {
		const folder = await twine().signalyChooseGameFolder(last.folder ?? home);

		folder && remember({folder, other: true});
	};
	const bad = check?.bad.length ?? 0;

	return (
		<main className="kk-page" data-testid="build">
			<CardPage note="терминал и пакет для телефонов — из того, что сейчас в истории" title="Собрать игру">
				<section>
					<h3>Куда</h3>
					<label className="kk-pickline">
						<input checked={!other} name="target" onChange={() => remember({other: false})} type="radio" />
						<span>
							В папку игры — где лежат картинки, звуки и видео
							<small>{home ?? 'папка ещё не выбрана'}</small>
						</span>
						<button className="kk-button" onClick={() => chooseGameFolder(story.id)} type="button">
							{home ? 'Другая папка игры…' : 'Выбрать папку игры…'}
						</button>
					</label>
					<label className="kk-pickline">
						<input checked={other} name="target" onChange={() => (last.folder ? remember({other: true}) : chooseOther())} type="radio" />
						<span>
							В отдельную папку, вместе с картинками, звуками и видео — отнести на другой компьютер
							<small>{last.folder ?? 'папка ещё не выбрана'}</small>
						</span>
						<button className="kk-button" onClick={chooseOther} type="button">
							Выбрать…
						</button>
					</label>
					<label className="kk-check">
						<input checked={!!last.intro} onChange={e => remember({intro: e.target.checked})} type="checkbox" /> и пакеты «до игры» — каждому свой, для чтения дома
					</label>
				</section>
				<section data-testid="build-check">
					<h3>Проверка</h3>
					{check ? <CheckLists brief check={check} home={home} onOpen={onOpen} /> : <p>Проверяю…</p>}
				</section>
				<div className="kk-row">
					<button className="kk-button kk-main" disabled={!!busy || !target} onClick={build} type="button">
						{busy ? 'Собираю…' : bad ? 'Собрать всё равно' : 'Собрать игру'}
					</button>
					<button className="kk-button" onClick={onPrint} type="button">
						QR-коды для печати…
					</button>
					<span aria-live="polite">{busy || (!target ? 'Сначала выберите папку.' : '')}</span>
				</div>
				{error && <p className="kk-notice">{error}</p>}
				{done && (
					<section className="kk-done" data-testid="build-done">
						<h3>Готово, {done.at}</h3>
						<dl className="kk-facts kk-wide">
							<div className="kk-fact">
								<dt>Терминал</dt>
								<dd>
									<b>{nameOf(done.html)}</b>
									<p>
										Открывается в Chrome на ноутбуке терминала. Рядом с ним должна лежать папка «media»
										{done.copied ? ` — она уже там: новых файлов ${done.copied.copied}, прежних ${done.copied.same}.` : '.'}
									</p>
								</dd>
							</div>
							<div className="kk-fact">
								<dt>Телефоны</dt>
								<dd>
									<b>{nameOf(done.pack)}</b> — версия {done.version}, картинок и звуков внутри: {done.put}
									<p>
										Перепишите его на каждый телефон игроков и на телефон мастера. Приложения на телефоне ещё нет — сначала установите его, один раз для всех игр:{' '}
										<a href="https://github.com/smanager7777777/signaly-app/releases/latest" rel="noreferrer" target="_blank">
											файл signaly-….apk
										</a>
										. Игры на телефоне ещё нет — «ЗАГРУЗИТЬ ПАКЕТ»; уже есть — мастерский код, «Загрузить другой пакет». Мастер увидит на пульте, у кого пакет старый.
									</p>
								</dd>
							</div>
							<div className="kk-fact">
								<dt>Коды входа</dt>
								<dd data-testid="build-keys">
									{done.keys.master && (
										<p>
											Мастерский код — <b>{done.keys.master}</b>
										</p>
									)}
									{done.keys.people.map((a, i) => (
										<React.Fragment key={i}>
											{i > 0 && ' · '}
											{a.name} — <b>{a.login}</b>
										</React.Fragment>
									))}
								</dd>
							</div>
							<div className="kk-fact">
								<dt>Соединить</dt>
								<dd>
									<ol>
										<li>Все устройства — в одной сети Wi-Fi: роутер или точка доступа на телефоне мастера. Интернет не нужен.</li>
										<li>Телефон мастера: мастерский код → «Пульт мастера (сеть)» → «Запустить центр на этом телефоне». Появится QR «СЕТЬ».</li>
										<li>Телефоны игроков: «СКАНЕР QR» → QR «СЕТЬ», потом — код входа персонажа.</li>
										<li>Терминал: Ctrl+Shift+N → «QR КАМЕРОЙ» или адрес с пульта мастера → «ПОДКЛЮЧИТЬ».</li>
									</ol>
								</dd>
							</div>
							{done.intro > 0 && (
								<div className="kk-fact">
									<dt>До игры</dt>
									<dd>Папка «До игры»: пакетов — {done.intro}, по одному на персонажа. Разошлите каждому его пакет заранее; в день игры они загрузят общий.</dd>
								</div>
							)}
							{done.retired > 0 && (
								<div className="kk-fact">
									<dt>Прежние пакеты</dt>
									<dd>Убраны в папку «Прежние пакеты»: {done.retired}. В папке игры остался один, нужный.</dd>
								</div>
							)}
							<div className="kk-fact">
								<dt>Пульт мастера на втором ноутбуке</dt>
								<dd>Если он есть: тот же {nameOf(done.pack)}, «Загрузить другой пакет».</dd>
							</div>
							{done.notes.length > 0 && (
								<div className="kk-fact">
									<dt>Обратите внимание</dt>
									<dd>
										{done.notes.map((n, i) => (
											<p key={i}>{n}</p>
										))}
									</dd>
								</div>
							)}
						</dl>
						<div className="kk-row">
							<button className="kk-button" onClick={() => bridge().openFile(done.folder)} type="button">
								Открыть папку
							</button>
							<button className="kk-button" onClick={() => bridge().openFile(done.html)} type="button">
								Открыть терминал в Chrome
							</button>
						</div>
					</section>
				)}
			</CardPage>
		</main>
	);
};
