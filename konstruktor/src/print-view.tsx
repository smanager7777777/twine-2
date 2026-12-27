// Конструктор СИГНАЛЫ (КН-10): «QR-коды для печати» — новые или все. Лист A4 (PDF) с подписями или отдельные картинки — в папку
// «QR» папки игры. Что напечатано, помнит сама история: новые коды видны и после правок агента.

import * as React from 'react';
import {drawQr} from '../../src/dialogs/signaly-app/signaly-app-media-tabs';
import type {Story} from '../../src/store/stories';
import {useGameFolder} from '../../src/store/use-game-folder';
import {storyToGame} from '../../src/util/signaly/signaly-app';
import {qrFileName, QrGroup, qrSchemes} from '../../src/util/signaly/signaly-app-qr';
import {codesTag, readCodes} from '../../src/util/signaly/signaly-codes';
import {bridge} from './bridge';
import {CardPage, QrPicture} from './library';
import {fileTitle} from './model/assemble';
import {oldPrints, PrintInfo, printRows, PrintRow, printSheet, shownCodes} from './model/prints';
import {isScreen} from './model/story-file';
import type {Project} from './project';

const groupNames: Record<QrGroup, string> = {
	chapters: 'Переход к главам',
	codes: 'Вещи, плакаты, записки',
	devices: 'Бейджи и предметы',
	logins: 'Вход персонажей',
	master: 'Мастеру',
	rooms: 'Отсеки',
	scenes: 'Сцены: багаж, шахта, рекреация'
};
const order: QrGroup[] = ['rooms', 'codes', 'devices', 'scenes', 'logins', 'chapters', 'master'];
const sizes = [3, 4, 5, 6, 8, 12, 17];
const colors: Record<string, string> = {bg: 'чёрный на зелёном', bw: 'чёрный на белом', gb: 'зелёный на чёрном'};

export const PrintView: React.FC<{project: Project; story: Story}> = ({project, story}) => {
	const {chooseGameFolder, gameFolder} = useGameFolder();
	const folder = gameFolder(story.id);
	const {notes} = project;
	const rows = React.useMemo(() => {
		const codes = story.passages.find(p => p.tags.includes(codesTag));

		return printRows(storyToGame(story.passages).game, readCodes(codes?.text ?? ''), notes.prints, notes.printed, shownCodes(story.passages.filter(isScreen).map(p => p.text)));
	}, [notes, story.passages]);
	const [size, setSize] = React.useState(5);
	const [scheme, setScheme] = React.useState('bw');
	const [caption, setCaption] = React.useState(true);
	const [picked, setPicked] = React.useState<Record<string, boolean>>({});
	const [note, setNote] = React.useState('');
	const [file, setFile] = React.useState('');
	const [busy, setBusy] = React.useState(false);
	const [current, setCurrent] = React.useState('');
	const paper = rows.filter(r => !r.skip);
	const fresh = paper.filter(r => !r.printed);
	const chosen = rows.filter(r => picked[r.code] ?? (!r.skip && !r.printed));
	const gone = oldPrints(rows, notes.printed);
	const look = qrSchemes.find(s => s.id === scheme)!;
	const row = rows.find(r => r.code === current);
	const today = new Date().toLocaleDateString('ru');

	/** Отмеченным — этот размер и цвет, запомнить. */
	const remember = () => project.setNotes({...notes, prints: {...notes.prints, ...Object.fromEntries(chosen.map(r => [r.code, {...notes.prints[r.code], scheme, size}]))}});
	const info = (code: string, patch: PrintInfo) => project.setNotes({...notes, prints: {...notes.prints, [code]: {...notes.prints[code], ...patch}}});
	const select = (list: PrintRow[]) => setPicked(Object.fromEntries(rows.map(r => [r.code, list.includes(r)])));

	async function save(kind: 'jpg' | 'pdf', list: PrintRow[]) {
		setNote('');
		setFile('');

		const to = folder ?? (await chooseGameFolder(story.id));

		if (!to || !list.length) {
			return;
		}
		setBusy(true);
		try {
			if (kind === 'pdf') {
				const all = list.length === paper.length;
				const name = `QR/${fileTitle(story.name)}_QR_${all ? 'все' : 'новые'}_${new Date().toLocaleDateString('sv')}.pdf`;
				const path = await bridge().pdf(to, name, printSheet(list, {bg: look.bg, caption, fg: look.fg, size}, `QR — ${story.name}`));

				setFile(path);
				setNote(`Лист готов: ${path}. Кодов на нём: ${list.length}. Они отмечены как напечатанные.`);
				project.setNotes({...notes, printed: {...notes.printed, ...Object.fromEntries(list.map(r => [r.code, today]))}});
			} else {
				const files = [];

				for (const r of list) {
					const title = [r.mark, r.title].filter(Boolean).join(' ');
					const canvas = drawQr(document.createElement('canvas'), r.code, {...(({bg, fg}) => ({bg, fg}))(qrSchemes.find(s => s.id === r.scheme) ?? look), caption: 'label', own: '', scheme: r.scheme ?? scheme, size: 1024}, caption ? title : '');
					const blob = await new Promise<Blob | null>(ok => canvas.toBlob(ok, 'image/jpeg', 0.95));

					files.push({data: new Uint8Array(await blob!.arrayBuffer()), name: `QR/${qrFileName(r.code, title)}`});
				}

				const paths = await bridge().writeGame(to, files);

				setFile(paths[0].replace(/[\\/][^\\/]+$/, ''));
				setNote(`Картинок записано: ${paths.length} — в папку «QR» папки игры.`);
			}
		} catch (e) {
			setNote(`Не записалось: ${(e as Error).message}`);
		} finally {
			setBusy(false);
		}
	}

	return (
		<>
			<aside className="kk-left kk-library" data-testid="print-list">
				<div className="kk-column-head kk-stack">
					<div className="kk-row">
						<button className="kk-button" onClick={() => select(fresh)} type="button">
							Только новые ({fresh.length})
						</button>
						<button className="kk-button" onClick={() => select(paper)} type="button">
							Все ({paper.length})
						</button>
					</div>
				</div>
				<div className="kk-scroll">
					{order
						.filter(g => rows.some(r => r.group === g))
						.map(g => {
							const list = rows.filter(r => r.group === g);

							return (
								<section key={g}>
									<div className="kk-chapter">
										<label className="kk-chapter-name kk-check">
											<input
												aria-label={`Все: ${groupNames[g]}`}
												checked={list.every(r => chosen.includes(r))}
												onChange={e => setPicked(old => ({...Object.fromEntries(rows.map(r => [r.code, chosen.includes(r)])), ...old, ...Object.fromEntries(list.map(r => [r.code, e.target.checked]))}))}
												type="checkbox"
											/>{' '}
											{groupNames[g]} <span className="kk-count">{list.length}</span>
										</label>
									</div>
									{list.map(r => (
										<div className="kk-take" key={r.code}>
											<input aria-label={`Печатать: ${r.title}`} checked={chosen.includes(r)} onChange={e => setPicked(old => ({...old, [r.code]: e.target.checked}))} type="checkbox" />
											<button aria-current={r.code === current} className="kk-screen kk-row-item" onClick={() => setCurrent(r.code)} title={r.title} type="button">
												<span className="kk-screen-name">
													{r.mark && <b>{r.mark} </b>}
													{r.title}
													<small>{[r.size ? `${r.size} см` : '', r.scheme && r.scheme !== 'bw' ? colors[r.scheme] : ''].filter(Boolean).map(x => `${x}, `)}{r.printed ? `напечатан ${r.printed}` : r.skip ? 'не печатать' : 'новый'}</small>
												</span>
											</button>
										</div>
									))}
								</section>
							);
						})}
				</div>
			</aside>
			<main className="kk-page" data-testid="print">
				<CardPage note={`отмечено: ${chosen.length}`} title="QR-коды для печати">
					<div className="kk-form-row">
						<label>
							Сторона, если у кода нет своей{' '}
							<select className="kk-input" onChange={e => setSize(Number(e.target.value))} value={size}>
								{sizes.map(n => (
									<option key={n} value={n}>
										{n} см
									</option>
								))}
							</select>
						</label>
						<label>
							Цвет{' '}
							<select className="kk-input" onChange={e => setScheme(e.target.value)} value={scheme}>
								{['bw', 'bg', 'gb'].map(id => (
									<option key={id} value={id}>
										{colors[id]}
									</option>
								))}
							</select>
						</label>
						<label className="kk-check">
							<input checked={caption} onChange={e => setCaption(e.target.checked)} type="checkbox" /> подписать, что это и где повесить
						</label>
						<button className="kk-button" disabled={!chosen.length} onClick={remember} title="На листе коды с разным размером и цветом встанут вместе" type="button">
							Запомнить этот размер и цвет у отмеченных ({chosen.length})
						</button>
					</div>
					<div className="kk-row">
						<button className="kk-button kk-main" disabled={busy || !chosen.length} onClick={() => save('pdf', chosen)} type="button">
							Сделать лист для печати ({chosen.length})
						</button>
						<button className="kk-button" disabled={busy || !chosen.length} onClick={() => save('jpg', chosen)} type="button">
							Отдельными картинками
						</button>
						{file && (
							<button className="kk-button" onClick={() => bridge().openFile(file)} type="button">
								Открыть
							</button>
						)}
					</div>
					{note && (
						<p aria-live="polite" className="kk-banner" data-testid="print-note">
							{note}
						</p>
					)}
					<p className="kk-where">Лист — PDF формата A4: пунктир — где резать. Обычный сканер телефона «зелёный на чёрном» читает не всегда, приложение игры — всегда.</p>
					{gone.length > 0 && (
						<p className="kk-notice">
							Напечатано раньше, а в игре больше нет — снимите со стен: {gone.map(code => [notes.prints[code]?.mark, notes.prints[code]?.title].filter(Boolean).join(' ') || code).join(', ')}.{' '}
							<button className="kk-link" onClick={() => project.setNotes({...notes, printed: Object.fromEntries(Object.entries(notes.printed).filter(([code]) => !gone.includes(code)))})} type="button">
								Уже снято
							</button>
						</p>
					)}
					{row && (
						<section data-testid="print-code">
							<h3>{row.title}</h3>
							<div className="kk-two">
								<QrPicture code={row.code} name={row.title} />
								<div className="kk-stack">
									<label>
										Отметка на листе
										<input className="kk-input" defaultValue={row.mark} key={`m${row.code}`} onBlur={e => e.target.value !== row.mark && info(row.code, {mark: e.target.value.trim()})} placeholder="Ф-1" />
									</label>
									<label>
										Что это и где повесить
										<input className="kk-input" defaultValue={row.title} key={`t${row.code}`} onBlur={e => e.target.value !== row.title && info(row.code, {title: e.target.value.trim()})} />
									</label>
									<label className="kk-check">
										<input checked={row.skip} onChange={e => info(row.code, {skip: e.target.checked})} type="checkbox" /> не печатать: показывает терминал или радио
									</label>
									<label>
										Сторона этого кода
										<select className="kk-input" onChange={e => info(row.code, {size: Number(e.target.value) || undefined})} value={row.size ?? ''}>
											<option value="">как у листа — {size} см</option>
											{sizes.map(n => (
												<option key={n} value={n}>
													{n} см
												</option>
											))}
										</select>
									</label>
									<label>
										Цвет этого кода
										<select className="kk-input" onChange={e => info(row.code, {scheme: e.target.value || undefined})} value={row.scheme ?? ''}>
											<option value="">как у листа — {colors[scheme]}</option>
											{Object.keys(colors).map(id => (
												<option key={id} value={id}>
													{colors[id]}
												</option>
											))}
										</select>
									</label>
									{row.printed && (
										<button
											className="kk-button"
											onClick={() => project.setNotes({...notes, printed: Object.fromEntries(Object.entries(notes.printed).filter(([code]) => code !== row.code))})}
											type="button"
										>
											Считать ненапечатанным
										</button>
									)}
								</div>
							</div>
						</section>
					)}
				</CardPage>
			</main>
		</>
	);
};

