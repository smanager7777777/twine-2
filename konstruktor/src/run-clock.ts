// Конструктор СИГНАЛЫ (КН-11): часы прогона главы — одни на терминал, телефон и центр: в speed раз быстрее настоящих; на паузе стоят.

export class RunClock {
	private from: number;
	private real = Date.now();
	/** Кто держит часы: пауза, остановка, ожидание страницы. */
	private held = new Set<string>();

	constructor(readonly speed: number, start = Date.now()) {
		this.from = start;
	}

	now() {
		return this.held.size ? this.from : this.from + (Date.now() - this.real) * this.speed;
	}

	hold(who: string, on: boolean) {
		this.from = this.now();
		this.real = Date.now();
		if (on) {
			this.held.add(who);
		} else {
			this.held.delete(who);
		}
	}
}
