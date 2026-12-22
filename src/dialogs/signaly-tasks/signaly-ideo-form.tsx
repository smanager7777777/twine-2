// «Twine СИГНАЛЫ 2», Терминал-11 (К6-г — терминальная; «Поля для Twine» — app/05, П-144; 06, 537, 620, 927, 932): карточка
// «Особые задания» окна «Задания» — game.ideo (как ideoCard редактора приложения): награда за первое (по персонажам),
// за каждое следующее и «Благодарность» (одна на игру). Музыка и голос терминала — окно «Строка событий».

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {AppGame} from '../../util/signaly/signaly-app';
import {newIdeoFirst} from '../../util/signaly/signaly-app-tasks';
import {CheckField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AccountsField, AppActions, AreaInput, ChapterField} from '../signaly-app/signaly-app-fields';

export const IdeoForm: React.FC<{ideo: AppGame; onChange: (ideo: AppGame) => void}> = ({ideo, onChange}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.tasksWindow.ideo.${key}`, options);
	const set = (patch: AppGame) => onChange({...ideo, ...patch});
	const setThanks = (patch: AppGame) => set({thanks: {...ideo.thanks, ...patch}});
	const setFirst = (i: number, patch: AppGame) => set({first: ideo.first.map((r: AppGame, k: number) => (k === i ? {...r, ...patch} : r))});

	return (
		<fieldset className="signaly-block-row signaly-tasks-ideo">
			<legend>{l('title')}</legend>
			<p className="signaly-field-hint">{l('hint')}</p>
			{ideo.first.map((r: AppGame, i: number) => (
				<fieldset className="signaly-block-row" key={String(r.id)}>
					<legend>{l('first', {n: i + 1})}</legend>
					<AccountsField label={l('who')} onChange={who => setFirst(i, {who})} value={r.who} />
					<AreaInput label={l('text')} onChange={text => setFirst(i, {text})} rows={2} value={r.text} />
					<AppActions actions={r.actions} onChange={actions => setFirst(i, {actions})} self />
					<button className="signaly-button" onClick={() => set({first: ideo.first.filter((_: AppGame, k: number) => k !== i)})} type="button">
						{l('remove')}
					</button>
				</fieldset>
			))}
			<button className="signaly-button" onClick={() => set({first: [...ideo.first, newIdeoFirst()]})} type="button">
				{l('add')}
			</button>
			<fieldset className="signaly-block-row">
				<legend>{l('rest')}</legend>
				<AreaInput label={l('restText')} onChange={restText => set({restText})} rows={2} value={ideo.restText} />
				<AppActions actions={ideo.rest} onChange={rest => set({rest})} self />
			</fieldset>
			<fieldset className="signaly-block-row">
				<legend>{l('thanks')}</legend>
				<CheckField hint={l('thanksHint')} label={l('thanksOn')} onChange={on => setThanks({on})} value={!!ideo.thanks.on} />
				{ideo.thanks.on && (
					<>
						<ChapterField label={l('thanksChapter')} onChange={chapter => setThanks({chapter})} value={ideo.thanks.chapter} />
						<TextField hint={l('thanksTitleHint')} label={l('thanksTitle')} onChange={title => setThanks({title})} value={ideo.thanks.title} />
						<AreaInput label={l('thanksText')} onChange={text => setThanks({text})} rows={8} value={ideo.thanks.text} />
					</>
				)}
			</fieldset>
		</fieldset>
	);
};
