// «Twine СИГНАЛЫ 2», экспресс Т23 (06, 192, 249, 367, 372, 550, 884, 888): окно «Объявления» — слева список, справа выбранное: когда, что
// звучит и видно, что с музыкой, таймер. Хранится в экране «Объявления» (signaly-announce.ts); до «Сохранить» ничего не пишется.

import {IconArrowDown, IconArrowUp} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {Story, updatePassage, useStoriesContext} from '../../store/stories';
import {
	Announce,
	announceGapDefault,
	announcePassageName,
	announceProblems,
	announceShort,
	announceStarts,
	announceTag,
	announceViews,
	newAnnounce,
	readAnnounceGap,
	readAnnounces,
	renameAnnounces,
	writeAnnounces
} from '../../util/signaly/signaly-announce';
import {knownVariables} from '../../util/signaly/signaly-variables';
import {CondField, useCondLists} from '../passage-edit/signaly-logic-form';
import {readSettings, settingsPassageOf, storyToGame} from '../../util/signaly/signaly-app';
import {eventHints} from '../../util/signaly/signaly-app-late';
import {engineVersionIn, withEngine} from '../../util/signaly/signaly-appearance';
import {signalyEngineVersion} from '../../util/signaly/signaly-engine';
import {freeSpot} from '../../util/signaly/signaly-keys';
import {CheckField, ChoiceField, RangeField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {EventField} from '../signaly-app/signaly-event-field';
import {AreaField, useLists} from '../passage-edit/signaly-block-panel';
import {saveStoryWithUpgrade} from '../signaly-upgrade';
import '../signaly-appearance/signaly-appearance.css';
import '../signaly-kinds/signaly-kinds.css';
import '../signaly-sounds/signaly-sounds.css';
import '../passage-edit/signaly-format-toolbar.css';

export const SignalyAnnounceWindow: React.FC<{onClose: () => void; story: Story}> = ({onClose, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.announce.${key}`, options);
	const {dispatch, stories} = useStoriesContext();
	const {media, passages} = useLists(story);
	const condLists = useCondLists(story);
	const variables = React.useMemo(() => knownVariables(story.passages), [story.passages]);
	const passage = story.passages.find(p => p.tags.includes(announceTag)) ?? story.passages.find(p => p.name === announcePassageName);
	const [rows, setRows] = React.useState<Announce[]>(() => readAnnounces(passage?.text ?? ''));
	/** Имя, под которым объявление записано в истории, — чтобы переименовать и в действиях; у новых его нет. */
	const was = React.useRef(new WeakMap<Announce, string>());
	const [gap, setGap] = React.useState(() => readAnnounceGap(passage?.text ?? ''));
	const [selected, setSelected] = React.useState(0);
	const [saved, setSaved] = React.useState(true);
	const speeches: Array<{id: string; name: string}> = React.useMemo(() => {
		const list = readSettings(settingsPassageOf(story.passages)?.text ?? '').game.speeches;

		return (Array.isArray(list) ? list : []).map(x => ({id: String(x.id), name: String(x.name || x.id)}));
	}, [story.passages]);
	const row = rows[selected];
	const found = announceProblems(rows, gap);
	const errors = [...(found.emptyName ? [l('problems.emptyName')] : []), ...(found.duplicates.length ? [l('problems.duplicates', {names: found.duplicates.join(', ')})] : [])];
	const warnings = [
		...(found.noStart.length ? [l('problems.noStart', {names: found.noStart.join(', ')})] : []),
		...(found.silent.length ? [l('problems.silent', {names: found.silent.join(', ')})] : []),
		...(found.noLine.length ? [l('problems.noLine', {names: found.noLine.join(', ')})] : [])
	];

	function change(next: Announce[]) {
		setRows(next);
		setSaved(false);
	}
	const set = (patch: Partial<Announce>) => change(
			rows.map((a, i) => {
				if (i !== selected) {
					return a;
				}

				const next = {...a, ...patch};

				was.current.set(next, was.current.get(a) ?? a.name);
				return next;
			})
		);
	const move = (by: number) => {
		const next = rows.slice();

		next.splice(selected + by, 0, next.splice(selected, 1)[0]);
		change(next);
		setSelected(selected + by);
	};

	function save() {
		const text = writeAnnounces(passage?.text ?? '', rows, gap);

		if (engineVersionIn(story.script) < signalyEngineVersion) {
			saveStoryWithUpgrade(dispatch, stories, story, {script: withEngine(story.script), stylesheet: story.stylesheet});
		}
		if (passage) {
			dispatch(updatePassage(story, passage, {text, tags: passage.tags.includes(announceTag) ? passage.tags : [...passage.tags, announceTag]}));
		} else {
			dispatch({
				type: 'createPassage',
				storyId: story.id,
				props: {name: announcePassageName, story: story.id, tags: [announceTag], text, ...freeSpot(story.passages)}
			});
		}

		const names = new Map(rows.filter(a => was.current.has(a) && was.current.get(a) !== a.name).map(a => [was.current.get(a)!, a.name]));

		// Прежнее имя ещё занято другим объявлением — действия относятся к нему.
		rows.forEach(a => names.delete(a.name));
		if (names.size) {
			story.passages.forEach(p => {
				const next = p === passage ? p.text : renameAnnounces(p.text, names);

				if (next !== p.text) {
					dispatch(updatePassage(story, p, {text: next}));
				}
			});
			rows.forEach(a => was.current.delete(a));
		}
		setSaved(true);
	}
	function close() {
		if (saved || window.confirm(t('signaly.appearance.confirmClose'))) {
			onClose();
		}
	}

	React.useEffect(() => {
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();

		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	const hints = React.useMemo(() => eventHints(storyToGame(story.passages).game), [story.passages]);
	const text = (key: 'name' | 'event' | 'when' | 'text' | 'done' | 'timertext' | 'timerend' | 'timerevent', hint = false) => (
		<TextField hint={hint ? l(`${key}Hint`) : undefined} label={l(key)} onChange={v => set({[key]: v})} value={row[key]} />
	);
	const num = (key: 'chapter' | 'minutes' | 'delay' | 'seconds' | 'silence' | 'timer' | 'timerat', hint = false) => (
		<TextField
			hint={hint ? l(`${key}Hint`) : undefined}
			label={l(key)}
			onChange={v => set({[key]: Math.max(key === 'chapter' ? 1 : 0, Number(v.replace(',', '.').replace(/[^0-9.]/g, '')) || 0)})}
			value={String(row[key])}
		/>
	);

	return (
		<div aria-label={l('title')} aria-modal="true" className="signaly-appearance-window signaly-sounds-window signaly-announce-window" role="dialog">
			<header className="signaly-appearance-header">
				<h2>
					{l('title')} — {story.name}
				</h2>
				<span className="signaly-appearance-status">{saved ? t('signaly.appearance.saved') : t('signaly.appearance.unsaved')}</span>
				<button className="signaly-button primary" disabled={saved || errors.length > 0} onClick={save} type="button">
					{t('signaly.appearance.save')}
				</button>
				<button className="signaly-button" onClick={close} type="button">
					{t('common.close')}
				</button>
			</header>
			<div className="signaly-appearance-body signaly-sounds-body">
				<div className="signaly-appearance-settings">
					<p className="signaly-field-hint">{l('intro')}</p>
					<RangeField
						hint={l('gapHint')}
						label={l('gap')}
						max={60}
						min={0}
						onChange={minutes => {
							setGap(minutes);
							setSaved(false);
						}}
						unit={l('gapUnit')}
						value={gap}
					/>
					{gap !== announceGapDefault && <p className="signaly-field-hint">{l('gapUsual', {n: announceGapDefault})}</p>}
					<div className="signaly-kinds-list">
						{rows.map((a, i) => (
							<button aria-pressed={i === selected} className="signaly-kinds-item" key={i} onClick={() => setSelected(i)} type="button">
								{a.name || l('noName')}
								<span className="signaly-sound-file">{l(`starts.${a.start}`)}</span>
							</button>
						))}
					</div>
					<div className="signaly-sound-actions">
						<button
							className="signaly-button"
							onClick={() => {
								change([...rows, newAnnounce(l('newName', {n: rows.length + 1}))]);
								setSelected(rows.length);
							}}
							type="button"
						>
							{l('add')}
						</button>
						<IconButton disabled={!row || selected === 0} icon={<IconArrowUp />} iconOnly label={t('signaly.logic.up')} onClick={() => move(-1)} />
						<IconButton disabled={!row || selected === rows.length - 1} icon={<IconArrowDown />} iconOnly label={t('signaly.logic.down')} onClick={() => move(1)} />
						<button
							className="signaly-button"
							disabled={!row}
							onClick={() => {
								if (window.confirm(l('confirmDelete', {name: row.name}))) {
									change(rows.filter((_, i) => i !== selected));
									setSelected(Math.max(0, selected - 1));
								}
							}}
							type="button"
						>
							{l('delete')}
						</button>
					</div>
				</div>
				<div className="signaly-sounds-editor">
					{[...errors, ...warnings].map(p => (
						<div className="signaly-notice" key={p}>
							{p}
						</div>
					))}
					{!row && <p className="signaly-field-hint">{l('none')}</p>}
					{row && (
						<>
							{text('name', true)}
							<h3>{l('whenHead')}</h3>
							<ChoiceField label={l('start')} onChange={v => set({start: v as Announce['start']})} options={announceStarts.map(value => ({label: l(`starts.${value}`), value}))} value={row.start} />
							{row.start === 'event' && <EventField hint={l('eventHint')} hints={hints} label={l('event')} onChange={v => set({event: v})} value={row.event} />}
							{row.start === 'when' && (
								<CondField expr={row.when} label={l('when')} lists={condLists} onChange={when => set({when})} variables={variables}>
									{text('when', true)}
								</CondField>
							)}
							{row.start === 'chapter' && (
								<>
									{num('chapter')}
									{num('minutes')}
								</>
							)}
							{row.start === 'manual' && <p className="signaly-field-hint">{l('manualHint', {name: row.name})}</p>}
							{row.start !== 'manual' && num('delay', true)}
							<h3>{l('whatHead')}</h3>
							{/* Конструктор-05: в поле — обычные строки; в истории перенос по-прежнему записан знаками «\n». */}
							<AreaField label={l('text')} onChange={v => set({text: v.replace(/\n/g, '\\n')})} value={row.text.replace(/\\n/g, '\n')} />
							<ChoiceField label={l('view')} onChange={v => set({view: v as Announce['view']})} options={announceViews.map(value => ({label: l(`views.${value}`), value}))} value={row.view} />
							<ChoiceField
								hint={media.audio.length === 0 ? t('signaly.blocks.noFiles') : undefined}
								label={l('audio')}
								onChange={audio => set({audio})}
								options={[{label: l('noAudio'), value: ''}, ...[...new Set([...(row.audio ? [row.audio] : []), ...media.audio])].map(f => ({label: f, value: f}))]}
								value={row.audio}
							/>
							{row.audio ? <RangeField label={l('volume')} max={100} min={0} onChange={volume => set({volume})} unit="%" value={row.volume} /> : !row.speech && num('seconds')}
							{row.audio && row.music !== 'pause' && !row.timer && (
								<>
									<CheckField hint={l('importantHint', {n: gap})} label={l('important')} onChange={important => set({important})} value={row.important} />
									{announceShort(row) && gap > 0 && num('seconds')}
								</>
							)}
							{!row.audio && (speeches.length > 0 || !!row.speech) && (
								<ChoiceField
									hint={l('speechHint')}
									label={l('speech')}
									onChange={speech => set({speech})}
									options={[
										{label: l('noSpeech'), value: ''},
										...(row.speech && !speeches.some(s => s.id === row.speech) ? [{label: l('goneSpeech', {id: row.speech}), value: row.speech}] : []),
										...speeches.map(s => ({label: s.name, value: s.id}))
									]}
									value={row.speech}
								/>
							)}
							<ChoiceField hint={l('musicHint')} label={l('music')} onChange={v => set({music: v as Announce['music']})} options={['over', 'pause'].map(value => ({label: l(`musics.${value}`), value}))} value={row.music} />
							{row.music === 'pause' && num('silence')}
							{text('done')}
							<h3>{l('timerHead')}</h3>
							<CheckField hint={l('timerOnHint')} label={l('timerOn')} onChange={on => set({timer: on ? 180 : 0})} value={row.timer > 0} />
							{row.timer > 0 && (
								<>
									{num('timer')}
									{num('timerat')}
									{text('timertext')}
									{text('timerend')}
									{text('timerevent')}
									<ChoiceField
										label={l('timergoto')}
										onChange={timergoto => set({timergoto})}
										options={[{label: l('stay'), value: ''}, ...[...new Set([...(row.timergoto ? [row.timergoto] : []), ...passages])].map(p => ({label: p, value: p}))]}
										value={row.timergoto}
									/>
								</>
							)}
						</>
					)}
				</div>
			</div>
		</div>
	);
};
