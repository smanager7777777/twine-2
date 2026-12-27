// Конструктор СИГНАЛЫ (КН-07): место, которое открывают щелчком в «Где используется»: файл, правило, мини-игра,
// отсек… Файл — своим окном (в «Приложении» конструктора его раньше было не открыть), остальное — готовыми окнами Twine
// сразу на нужной записи.

import * as React from 'react';
import {createPortal} from 'react-dom';
import {AppBlockForm} from '../../src/dialogs/passage-edit/signaly-app-block-form';
import {SignalyAnnounceWindow} from '../../src/dialogs/signaly-announce/signaly-announce-window';
import {SignalyAppWindow} from '../../src/dialogs/signaly-app/signaly-app-window';
import {SignalyBusyWindow} from '../../src/dialogs/signaly-busy/signaly-busy-window';
import {SignalyEventsWindow} from '../../src/dialogs/signaly-events/signaly-events-window';
import {SignalyGamesWindow} from '../../src/dialogs/signaly-games/signaly-games-window';
import {SignalyMusicWindow} from '../../src/dialogs/signaly-music/signaly-music-window';
import {SignalyTickerWindow} from '../../src/dialogs/signaly-ticker/signaly-ticker-window';
import {Passage, Story, updatePassage, useStoriesContext} from '../../src/store/stories';
import {appBlockTag} from '../../src/util/signaly/signaly-app';
import {readBlockHead} from '../../src/util/signaly/signaly-app-model';
import {Place} from './model/uses';

export type OutPlace = Extract<Place, {kind: 'app' | 'window'}> | {id: string; kind: 'file' | 'game' | 'rule'};

/** Текст файла по кускам: слова и вставки (звук, картинка). Первая строка — настройки, их правит форма. */
export function fileParts(text: string): Array<{media: string; text: string}> {
	const nl = text.indexOf('\n');
	const body = nl < 0 ? '' : text.slice(nl + 1);
	const out: Array<{media: string; text: string}> = [];
	let at = 0;

	for (const m of body.matchAll(/^<<app-([\w-]+)((?:[^\\">]|"(?:\\.|[^"\\])*"|>(?!>))*)>>$/gm)) {
		out.push({media: '', text: body.slice(at, m.index)}, {media: `${m[1] === 'audio' ? 'Звук' : m[1] === 'image' ? 'Картинка' : 'Вставка'}: ${/"((?:\\.|[^"\\])*)"/.exec(m[2])?.[1] || 'файл не выбран'}`, text: m[0]});
		at = m.index! + m[0].length;
	}
	out.push({media: '', text: body.slice(at)});
	return out;
}

const Area: React.FC<{label: string; onChange: (text: string) => void; value: string}> = ({label, onChange, value}) => (
	<textarea aria-label={label} className="kk-input kk-area" onChange={e => onChange(e.target.value)} rows={Math.min(24, Math.max(2, value.split('\n').length + Math.ceil(value.length / 90)))} value={value} />
);

const FileDialog: React.FC<{onClose: () => void; passage: Passage; story: Story}> = ({onClose, passage, story}) => {
	const {dispatch} = useStoriesContext();
	const {text} = passage;
	const setText = (next: string) => next !== text && dispatch(updatePassage(story, passage, {text: next}));
	const parts = fileParts(text);
	const setPart = (i: number, value: string) => setText(`${text.split('\n', 1)[0]}\n${parts.map((p, k) => (k === i ? value : p.text)).join('')}`);

	React.useEffect(() => {
		const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();

		window.addEventListener('keydown', close);
		return () => window.removeEventListener('keydown', close);
	}, [onClose]);

	return (
		<div className="kk-shade" onMouseDown={e => e.target === e.currentTarget && onClose()}>
			<div aria-label="Файл" aria-modal="true" className="kk-dialog kk-file-dialog" role="dialog">
				<div className="kk-dialog-head">
					<h2>Файл: {passage.name}</h2>
					<button className="kk-button kk-main" onClick={onClose} type="button">
						Готово
					</button>
				</div>
				<div className="kk-scroll kk-file-body">
					<div className="kk-props">
						<h3>Что читают игроки</h3>
						{parts.map((p, i) =>
							p.media ? (
								<p className="kk-chip-line" key={i}>
									{p.media}
								</p>
							) : (
								(p.text.trim() || parts.length === 1) && <Area key={i} label="Текст файла" onChange={value => setPart(i, value)} value={p.text} />
							)
						)}
					</div>
					<div className="kk-props">
						<AppBlockForm onRemove={() => {
							onClose();
							dispatch({passageId: passage.id, storyId: story.id, type: 'deletePassage'});
						}} onTag={() => dispatch(updatePassage(story, passage, {tags: [...passage.tags, appBlockTag]}))} onText={setText} passage={passage} story={story} tagged={passage.tags.includes(appBlockTag)} text={text} />
					</div>
				</div>
			</div>
		</div>
	);
};

export const PlaceWindow: React.FC<{onClose: () => void; place: OutPlace; story: Story}> = ({onClose, place, story}) => {
	switch (place.kind) {
		case 'file': {
			const passage = story.passages.find(p => p.tags.includes(appBlockTag) && readBlockHead(p.text)?.id === place.id);

			return passage ? <FileDialog onClose={onClose} passage={passage} story={story} /> : null;
		}
		case 'rule':
			return createPortal(<SignalyEventsWindow onClose={onClose} rule={place.id} story={story} />, document.body);
		case 'game':
			return createPortal(<SignalyGamesWindow game={place.id} onClose={onClose} story={story} />, document.body);
		case 'app':
			return createPortal(<SignalyAppWindow onClose={onClose} start={place} story={story} />, document.body);
		default:
			if (place.name === 'announce') {
				return createPortal(<SignalyAnnounceWindow onClose={onClose} story={story} />, document.body);
			}
			if (place.name === 'ticker') {
				return createPortal(<SignalyTickerWindow onClose={onClose} story={story} />, document.body);
			}
			if (place.name === 'music') {
				return createPortal(<SignalyMusicWindow onClose={onClose} story={story} />, document.body);
			}
			return createPortal(<SignalyBusyWindow onClose={onClose} story={story} />, document.body);
	}
};
