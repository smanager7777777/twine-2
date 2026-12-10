// «Twine СИГНАЛЫ», Терминал-02 (К0-б, Т46-1): свои звуки приложения (game.soundSet — mp3 из пакета на события
// приложения, с главы, по желанию — у отдельных персонажей; как SG.normalize П25) и порог «в руках» (game.handsThr,
// м/с², П26) — во вкладке «Общее» окна «Приложение». Терминал-05 (Т61-3 в): у своего звука — «громко, из динамика»
// (loud); голос проверки звука — записи чисел 1…9 (game.soundCheck; П40, 06, 540; от трёх записей — только записанные).
// Терминал-06 (Т63-1 а, Т63-2 б; П-127): у своего звука — «шёпот» (quiet, ползунок «Тихий»); «Образец текста» — одна запись
// (game.textSample), образец ползунка «Текст»; голос проверки звука — образец «Тихого» (числа записывают шёпотом).

import * as React from 'react';
import {Story} from '../../store/stories';
import {AppGame} from '../../util/signaly/signaly-app';
import {
	soundCheckDigits,
	soundCheckMin,
	soundCheckOf,
	soundCheckRecorded,
	soundLoud,
	soundQuiet,
	textSampleOf,
	uid,
	withSoundCheck,
	withSoundLoud,
	withSoundQuiet,
	withTextSample
} from '../../util/signaly/signaly-app-model';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AppMediaPick} from './signaly-app-media-pick';
import {AccountsField, ChapterField, NumField, usePhoneL} from './signaly-app-fields';

/** События приложения, на которые ставится свой звук (SOUND_EVENTS приложения). Терминал-04 (Т58-7 а; П-122
 *  приложения): «напоминание о непрочитанном файле» (remind) и «Прочтено» (read). */
export const soundEvents = ['note', 'msg', 'ok', 'err', 'scan', 'glitch', 'win', 'lose', 'remind', 'read'];
/** Порог «в руках» по умолчанию (SG.normalize). */
export const handsThrDefault = 0.08;

export const SoundSetFields: React.FC<{game: AppGame; set: (patch: AppGame) => void; story?: Story}> = ({game, set, story}) => {
	const l = usePhoneL();
	const list: AppGame[] = Array.isArray(game.soundSet) ? game.soundSet : [];
	const setAt = (i: number, patch: AppGame) => set({soundSet: list.map((x, k) => (k === i ? {...x, ...patch} : x))});

	return (
		<>
			<div className="signaly-field">
				<div className="signaly-field-label">{l('sounds.own', {n: list.length})}</div>
				<div className="signaly-field-hint">{l('sounds.ownHint')}</div>
				{list.map((x, i) => (
					<fieldset className="signaly-block-row signaly-app-sound-row" key={String(x.id ?? i)}>
						<legend>{l(`sounds.ev.${soundEvents.includes(x.ev) ? x.ev : 'note'}`)}</legend>
						<ChoiceField
							label={l('sounds.event')}
							onChange={ev => set({soundSet: list.map((y, k) => (k === i ? withSoundLoud({...y, ev}, typeof y.loud === 'boolean' ? y.loud : soundLoud({ev})) : y))})}
							options={soundEvents.map(ev => ({label: l(`sounds.ev.${ev}`), value: ev}))}
							value={String(x.ev ?? 'note')}
						/>
						{story ? (
							<AppMediaPick label={l('sounds.file')} onChange={file => setAt(i, {file})} story={story} type="audio" value={String(x.file ?? '')} />
						) : (
							<TextField label={l('sounds.file')} onChange={file => setAt(i, {file: file.trim()})} value={String(x.file ?? '')} />
						)}
						<ChapterField label={l('sounds.chapter')} onChange={chapter => setAt(i, {chapter})} value={Number(x.chapter) || 1} />
						<AccountsField hint={l('sounds.whoHint')} label={l('sounds.who')} onChange={who => setAt(i, {who})} value={x.who} />
						<CheckField
							hint={l('sounds.loudHint')}
							label={l('sounds.loud')}
							onChange={loud => set({soundSet: list.map((y, k) => (k === i ? withSoundLoud(y, loud) : y))})}
							value={soundLoud(x)}
						/>
						<CheckField
							hint={l('sounds.quietHint')}
							label={l('sounds.quiet')}
							onChange={quiet => set({soundSet: list.map((y, k) => (k === i ? withSoundQuiet(y, quiet) : y))})}
							value={soundQuiet(x)}
						/>
						<button className="signaly-button" onClick={() => set({soundSet: list.filter((_, k) => k !== i)})} type="button">
							{l('sounds.remove')}
						</button>
					</fieldset>
				))}
				<button
					className="signaly-button"
					onClick={() => set({soundSet: [...list, {id: uid('snd'), ev: 'note', file: '', chapter: 1, who: []}]})}
					type="button"
				>
					{l('sounds.add')}
				</button>
			</div>
			<NumField
				hint={l('sounds.handsHint')}
				label={l('sounds.hands')}
				max={2}
				onChange={v => set({handsThr: v > 0 ? v : undefined})}
				value={Number(game.handsThr) > 0 ? Number(game.handsThr) : handsThrDefault}
			/>
		</>
	);
};

/** Терминал-05 (П40 — 06, 540; Т61-2 а): голос проверки звука — записи чисел 1…9 (game.soundCheck). Нет записи числа —
 *  приложение говорит его синтезом речи, а без синтеза — сигналами. */
export const SoundCheckFields: React.FC<{game: AppGame; set: (patch: AppGame) => void; story?: Story}> = ({game, set, story}) => {
	const l = usePhoneL();
	const rec = soundCheckRecorded(game);
	const put = (d: number, file: string) => {
		const next = withSoundCheck(game, d, file);

		set({soundCheck: next.soundCheck});
	};

	return (
		<fieldset className="signaly-block-row signaly-app-sound-check">
			<legend>{l('sounds.check')}</legend>
			<div className="signaly-field-hint">{l('sounds.checkHint')}</div>
			{Array.from({length: soundCheckDigits}, (_, i) => i + 1).map(d =>
				story ? (
					<AppMediaPick key={d} label={l('sounds.checkDigit', {d})} onChange={file => put(d, file)} story={story} type="audio" value={soundCheckOf(game, d)} />
				) : (
					<TextField key={d} label={l('sounds.checkDigit', {d})} onChange={file => put(d, file)} value={soundCheckOf(game, d)} />
				)
			)}
			<div className="signaly-field-hint">
				{rec.length === 0
					? l('sounds.checkNone')
					: rec.length < soundCheckMin
					? l('sounds.checkFew')
					: rec.length < soundCheckDigits
					? l('sounds.checkSome', {digits: rec.join(', ')})
					: l('sounds.checkAll')}
			</div>
			{story ? (
				<AppMediaPick hint={l('sounds.textSampleHint')} label={l('sounds.textSample')} onChange={file => set({textSample: withTextSample(game, file).textSample})} story={story} type="audio" value={textSampleOf(game)} />
			) : (
				<TextField hint={l('sounds.textSampleHint')} label={l('sounds.textSample')} onChange={file => set({textSample: withTextSample(game, file).textSample})} value={textSampleOf(game)} />
			)}
		</fieldset>
	);
};
