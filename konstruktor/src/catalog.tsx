// Конструктор СИГНАЛЫ: окно «Каталог деталей» — свои детали (КН-12) и готовые.

import * as React from 'react';
import {catalog, catalogGroups, CatalogItem} from './catalog-items';
import {parseParts} from './model/parts';
import type {OwnPart} from './model/own-parts';
import {AskName} from './ask-name';
import type {OwnParts} from './use-own-parts';

/** Снимка нет (деталь не видна на экране) — картинка из каталога по её виду. */
function artOf(part: OwnPart): React.ReactNode {
	if (part.art) {
		return <img alt="" className="kk-art kk-photo" src={part.art} />;
	}

	const first = parseParts(part.text).find(p => p.type !== 'gap');
	const id = first?.type === 'block' ? first.block : first?.type === 'box' ? (first.cls === 't-head' ? 'head' : 'frame') : first?.type === 'link' ? 'link' : first?.type === 'variants' ? 'variants' : first?.type === 'text' ? 'text' : 'do';

	return catalog.find(c => c.id === id)?.art ?? catalog[0].art;
}

export const Catalog: React.FC<{onClose: () => void; onOwn: (part: OwnPart) => void; onPick: (item: CatalogItem) => void; own: OwnParts; where: string}> = ({onClose, onOwn, onPick, own, where}) => {
	const [search, setSearch] = React.useState('');
	const [naming, setNaming] = React.useState<OwnPart>();
	const [note, setNote] = React.useState('');
	const q = search.trim().toLowerCase();
	const fits = (c: {about?: string; name: string}) => !q || `${c.name} ${c.about ?? ''}`.toLowerCase().includes(q);
	const mine = own.list.filter(fits);
	const tell = (work: Promise<string | undefined>) => work.then(s => s !== undefined && setNote(s), e => setNote((e as Error).message));

	React.useEffect(() => {
		const close = (e: KeyboardEvent) => e.key === 'Escape' && !naming && onClose();

		window.addEventListener('keydown', close);
		return () => window.removeEventListener('keydown', close);
	}, [naming, onClose]);

	return (
		<div className="kk-shade" onMouseDown={e => e.target === e.currentTarget && onClose()}>
			<div aria-label="Каталог деталей" aria-modal="true" className="kk-catalog" role="dialog">
				<div className="kk-dialog-head">
					<h2>Каталог деталей</h2>
					<span className="kk-where">Встанет: {where}</span>
					<input aria-label="Найти деталь" autoFocus className="kk-input" onChange={e => setSearch(e.target.value)} placeholder="Найти: код, видео, замок…" value={search} />
					<button aria-label="Закрыть каталог" className="kk-x" onClick={onClose} type="button">
						×
					</button>
				</div>
				<div className="kk-scroll">
					{(!q || mine.length > 0) && (
						<section data-testid="own-parts">
							<div className="kk-own-head">
								<h3>Свои детали</h3>
								<button className="kk-link" onClick={() => tell(own.fromFile().then(n => (n === undefined ? undefined : n ? `Взято из файла: ${n}.` : 'В этом файле нового нет.')))} type="button">
									Взять из файла…
								</button>
								{own.list.length > 0 && (
									<button className="kk-link" onClick={() => tell(own.toFile().then(path => path && `Сохранено: ${path}`))} type="button">
										Сохранить в файл…
									</button>
								)}
								{note && <span className="kk-where">{note}</span>}
							</div>
							{!own.list.length && <p className="kk-empty">Пока нет. Соберите рамку с кнопками или замок, выберите на экране и нажмите справа «Сохранить как свою» — она появится здесь, в любой игре на этом компьютере.</p>}
							<div className="kk-cards">
								{mine.map(part => (
									<div className="kk-own" key={part.id}>
										<button className="kk-card" onClick={() => onOwn(part)} type="button">
											{artOf(part)}
											<b>{part.name}</b>
											<span>{[part.from && `из игры «${part.from}»`, part.date?.split('-').reverse().join('.')].filter(Boolean).join(', ')}</span>
										</button>
										<div className="kk-own-tools">
											<button className="kk-link" onClick={() => setNaming(part)} type="button">
												Переименовать
											</button>
											<button
												className="kk-link"
												onClick={() => window.confirm(`Удалить «${part.name}» из своих деталей? Там, где она уже стоит, ничего не изменится. Вернуть её будет нельзя.`) && tell(own.remove(part.id).then(() => ''))}
												type="button"
											>
												Удалить
											</button>
										</div>
									</div>
								))}
							</div>
						</section>
					)}
					{catalogGroups.map(group => {
						const items = catalog.filter(c => c.group === group && fits(c));

						return items.length ? (
							<section key={group}>
								<h3>{group}</h3>
								<div className="kk-cards">
									{items.map(item => (
										<button className="kk-card" key={item.id} onClick={() => onPick(item)} type="button">
											{item.art}
											<b>{item.name}</b>
											<span>{item.about}</span>
										</button>
									))}
								</div>
							</section>
						) : null;
					})}
					{!catalog.some(fits) && !mine.length && <p className="kk-empty">Такой детали нет. Напишите в чат, чего не хватает, — деталь добавят в движок.</p>}
				</div>
			</div>
			{naming && (
				<AskName
					label="Как назвать деталь?"
					onClose={() => setNaming(undefined)}
					onDone={name => {
						setNaming(undefined);
						tell(own.rename(naming.id, name).then(() => ''));
					}}
					start={naming.name}
					taken={own.list.map(p => p.name)}
				/>
			)}
		</div>
	);
};
