// «Twine СИГНАЛЫ 2», экспресс Т24 (06, 434): вкладка «Пакет» — начать с нуля и шаги «что уже есть, что дальше».

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {AppGame, StoryPassage} from '../../util/signaly/signaly-app';
import {accountsOf} from '../../util/signaly/signaly-app-model';
import {startPack, startSteps} from '../../util/signaly/signaly-app-start';
import {CodeTable} from '../../util/signaly/signaly-codes';
import {NumField} from './signaly-app-fields';
import type {AppTab} from './signaly-app-tabs';

export const PackStart: React.FC<{
	folder: boolean;
	game: AppGame;
	onStart: (next: {game: AppGame; table: CodeTable}) => void;
	onTab: (tab: AppTab) => void;
	passages: StoryPassage[];
	table: CodeTable;
	tasks: number;
}> = ({folder, game, onStart, onTab, passages, table, tasks}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.app.start.${key}`, options);
	const [people, setPeople] = React.useState(8);
	const [chapters, setChapters] = React.useState(3);

	return (
		<section className="signaly-check-group">
			{accountsOf(table).length === 0 && (
				<>
					<h3>{l('head')}</h3>
					<p className="signaly-field-hint">{l('hint')}</p>
					<NumField label={l('people')} max={30} min={1} onChange={n => setPeople(Math.max(1, Math.min(30, Math.round(n))))} value={people} />
					<NumField label={l('chapters')} max={20} min={1} onChange={n => setChapters(Math.max(1, Math.min(20, Math.round(n))))} value={chapters} />
					<button className="signaly-button primary" onClick={() => onStart(startPack(game, table, people, chapters))} type="button">
						{l('go')}
					</button>
				</>
			)}
			<h3>{l('steps')}</h3>
			<ol className="signaly-app-steps">
				{startSteps(passages, game, table, folder, tasks).map(s => (
					<li key={s.id}>
						{s.done && <span className="signaly-check-ok">✓ </span>}
						{l(`step.${s.id}`, {n: s.count})}
						{s.tab && (
							<>
								{' '}
								<button className="signaly-check-link" onClick={() => onTab(s.tab!)} type="button">
									{l('open')}
								</button>
							</>
						)}
					</li>
				))}
			</ol>
		</section>
	);
};
