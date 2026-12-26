// Конструктор СИГНАЛЫ: окно «Каталог деталей».

import * as React from 'react';
import {catalog, catalogGroups, CatalogItem} from './catalog-items';

export const Catalog: React.FC<{onClose: () => void; onPick: (item: CatalogItem) => void; where: string}> = ({onClose, onPick, where}) => {
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const fits = (c: CatalogItem) => !q || `${c.name} ${c.about}`.toLowerCase().includes(q);

	React.useEffect(() => {
		const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();

		window.addEventListener('keydown', close);
		return () => window.removeEventListener('keydown', close);
	}, [onClose]);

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
					{!catalog.some(fits) && <p className="kk-empty">Такой детали нет. Напишите в чат, чего не хватает, — деталь добавят в движок.</p>}
				</div>
			</div>
		</div>
	);
};
