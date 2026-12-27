// Конструктор СИГНАЛЫ (КН-11): справка — оглавление слева, страница окна справа: что это, картинка с цифрами, как сделать.

import * as React from 'react';
import {HelpId, helpGroups, HelpPage, helpPages} from './help-pages';

const pictures = import.meta.glob('./help/*.webp', {eager: true, import: 'default', query: '?url'}) as Record<string, string>;
const page = (id: HelpId): HelpPage => helpPages.find(p => p.id === id)!;

export const HelpView: React.FC<{id: HelpId; onBack?: () => void; onPick: (id: HelpId) => void; onWindow?: (id: HelpId) => void}> = ({id, onBack, onPick, onWindow}) => {
	const [search, setSearch] = React.useState('');
	const top = React.useRef<HTMLElement>(null);
	const q = search.trim().toLowerCase();
	const p = page(id);
	const picture = pictures[`./help/${id}.webp`];

	React.useEffect(() => void top.current?.scrollTo(0, 0), [id]);

	return (
		<>
			<aside className="kk-left kk-library" data-testid="help-list">
				<div className="kk-column-head">
					<input aria-label="Найти в справке" className="kk-input" onChange={e => setSearch(e.target.value)} placeholder="Найти в справке" value={search} />
				</div>
				<div className="kk-scroll">
					{helpGroups.map(g => {
						const ids = g.ids.filter(x => !q || JSON.stringify([page(x).title, page(x).lead, page(x).marks, page(x).how]).toLowerCase().includes(q));

						return (
							ids.length > 0 && (
								<section key={g.title}>
									<div className="kk-chapter">
										<span className="kk-chapter-name">{g.title}</span>
									</div>
									{ids.map(x => (
										<button aria-current={x === id} className="kk-screen kk-row-item" key={x} onClick={() => onPick(x)} type="button">
											<span className="kk-screen-name">{page(x).title}</span>
										</button>
									))}
								</section>
							)
						);
					})}
				</div>
			</aside>
			<main className="kk-page kk-help" data-testid="help" ref={top}>
				<div className="kk-card-page">
					<div className="kk-title">
						<h1>{p.title}</h1>
						{onBack && (
							<button className="kk-button" onClick={onBack} type="button">
								← Вернуться
							</button>
						)}
						{onWindow && !['new', 'own', 'safe', 'samples', 'start', 'try', 'whole'].includes(id) && (
							<button className="kk-link" onClick={() => onWindow(id)} type="button">
								Открыть это окно
							</button>
						)}
					</div>
					<p className="kk-help-lead">{p.lead}</p>
					{picture && (
						<figure>
							<img alt={`Окно «${p.title}» с цифрами`} src={picture} />
						</figure>
					)}
					<ol className="kk-help-marks">
						{p.marks.map((m, i) => (
							<li key={i}>{m.text}</li>
						))}
					</ol>
					{p.how.map(h => (
						<section key={h.q}>
							<h3>{h.q}</h3>
							<ol>
								{h.steps.map((s, i) => (
									<li key={i}>{s}</li>
								))}
							</ol>
						</section>
					))}
					<p>
						Ещё:{' '}
						{p.also.map((x, i) => (
							<React.Fragment key={x}>
								{i > 0 && ', '}
								<button className="kk-link" onClick={() => onPick(x)} type="button">
									{page(x).title}
								</button>
							</React.Fragment>
						))}
					</p>
				</div>
			</main>
		</>
	);
};
