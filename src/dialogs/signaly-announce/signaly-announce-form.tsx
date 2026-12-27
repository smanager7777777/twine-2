// «Twine СИГНАЛЫ 2», экспресс Т23: настройки одного объявления — когда, что звучит и видно, что с музыкой, таймер.
// Конструктор-09: вынесены из окна «Объявления» — та же форма стоит в окне конструктора.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story} from '../../store/stories';
import {Announce, announceShort, announceStarts, announceViews} from '../../util/signaly/signaly-announce';
import {readSettings, settingsPassageOf, storyToGame} from '../../util/signaly/signaly-app';
import {eventHints} from '../../util/signaly/signaly-app-late';
import {knownVariables} from '../../util/signaly/signaly-variables';
import {AreaField, useLists} from '../passage-edit/signaly-block-panel';
import {CondField, useCondLists} from '../passage-edit/signaly-logic-form';
import {CheckField, ChoiceField, RangeField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {EventField} from '../signaly-app/signaly-event-field';

export const AnnounceForm: React.FC<{
	/** Короткие с голосом — не чаще раза в столько минут. */
	gap: number;
	row: Announce;
	set: (patch: Partial<Announce>) => void;
	story: Story;
}> = ({gap, row, set, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.announce.${key}`, options);
	const {media, passages} = useLists(story);
	const condLists = useCondLists(story);
	const variables = React.useMemo(() => knownVariables(story.passages), [story.passages]);
	const speeches: Array<{id: string; name: string}> = React.useMemo(() => {
		const list = readSettings(settingsPassageOf(story.passages)?.text ?? '').game.speeches;

		return (Array.isArray(list) ? list : []).map(x => ({id: String(x.id), name: String(x.name || x.id)}));
	}, [story.passages]);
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
	);
};
