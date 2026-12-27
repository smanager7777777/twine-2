// Конструктор СИГНАЛЫ: «Попробовать» — копия истории для пробы. Первый экран ставит нужные значения и открывает
// выбранный; в файл истории копия не попадает.

import {Story} from '../../../src/store/stories';
import {findEvent, parseEventArgs} from '../../../src/util/signaly/signaly-events';
import {Setup} from './satisfy';
import {isEvent} from './story-file';

export const startName = 'Проба конструктора';

export interface TryOptions {
	/** Событие истории, которое пробуют: оно ещё не случилось, а ждать его долго не нужно. */
	event?: string;
	screen: string;
	setup: Setup;
	/** Общее состояние у центра и адрес; нет — проба без сети. */
	net?: {state: Record<string, unknown>; url: string};
}

/** Условие события — от «<<sg-event» до «>>» без слов перед ним. */
function eventOf(text: string) {
	const head = findEvent(text);

	return head && parseEventArgs(text.slice(head.from + '<<sg-event'.length, head.to - 2));
}

/**
 * Событие «повторять» с условием, которое уже верно, срабатывает не сразу, а когда условие станет верным заново:
 * условие идёт через setup.kkGate — пока оно держится с самого начала, для игры его как бы нет.
 */
function gated(name: string, text: string) {
	const head = findEvent(text)!;
	const args = text.slice(head.from, head.to);
	const {expr} = eventOf(text)!;
	const at = args.lastIndexOf(expr);

	return `${text.slice(0, head.from)}${args.slice(0, at)}setup.kkGate(${JSON.stringify(name)}, (${expr}))${args.slice(at + expr.length)}${text.slice(head.to)}`;
}

/** Работает в игре (setup.kkTry): s — то, что ниже собирает tryStory. */
const script = `
setup.kkHold = {};
setup.kkGate = function (name, yes) {
	if (setup.kkHold[name] && SugarCube.State.passage === window.kkSetup.screen) {
		setup.kkHold[name] = 'here';
	}
	if (setup.kkHold[name] === 'here' && !yes) {
		delete setup.kkHold[name];
	}
	return !setup.kkHold[name] && !!yes;
};
setup.kkTry = function () {
	var s = window.kkSetup;
	var v = SugarCube.State.variables;
	var N = window.SgTermNet;
	var norm = function (x) { return String(x === undefined ? '' : x).trim().toLowerCase().replace(/ё/g, 'е').replace(/\\s+/g, ' '); };
	Object.assign(v, s.vars);
	v.sgNet = v.sgNet || {};
	v.sgNet.got = v.sgNet.got || {};
	// Имена игра помнит маленькими буквами: «msg-B» — как «msg-b».
	Object.keys(s.got).forEach(function (key) {
		var k = key.split('|');
		v.sgNet.got[k[0] + '|' + norm(k[1]) + '|' + norm(k[2])] = s.got[key];
	});
	v.sgVisits = Object.assign(v.sgVisits || {}, s.visits);
	Object.keys(s.marks).forEach(function (list) {
		var key = norm(list);
		v.sgMarks = v.sgMarks || {};
		v.sgMarks[key] = {};
		s.marks[list].forEach(function (item) {
			v.sgMarks[key][item.toLowerCase().replace(/ё/g, 'е')] = 1;
		});
	});
	if (N) {
		N.state = Object.assign({}, N.state, s.net ? s.net.state : {});
		if (!s.net && s.chapter) {
			N.state.chapter = {n: s.chapter};
		}
		if (!s.net && s.trip) {
			N.state.trip = s.trip;
		}
		// Общие с телефонами значения — сразу те, что у центра: до связи условия уже верны.
		Object.keys(N.state).forEach(function (k) {
			var name = /^var:([^@]+)$/.exec(k);
			if (name && setup.signaly.shared && setup.signaly.shared[name[1]]) {
				v[name[1]] = N.state[k];
			}
		});
	}
	if (s.chance) {
		setup.signaly.chanceFirst = s.chance;
	}
	if (s.messages) {
		// пришли все сообщения истории, и ни одно ещё не прочли
		setup.signaly.messageRows().forEach(function (r) {
			if (r.on) {
				v.sgNet.got['event|' + norm(r.on) + '|'] = 1;
			}
		});
	}
	// Что по условиям уже должно было случиться — случилось раньше: проба остаётся на своём экране, а новое сработает как в игре.
	s.events.forEach(function (e) {
		var re = /setup\\.phoneNew\\(\\s*"((?:\\\\.|[^"\\\\])*)"\\s*,\\s*"((?:\\\\.|[^"\\\\])*)"\\s*(?:,\\s*"((?:\\\\.|[^"\\\\])*)"\\s*)?\\)/g;
		var m, yes = false;
		v.sgSeen = v.sgSeen || {};
		while ((m = re.exec(e.expr))) {
			v.sgSeen[e.name] = v.sgSeen[e.name] || {};
			v.sgSeen[e.name][m[1] + '|' + norm(m[2]) + '|' + norm(m[3])] = setup.phone(m[1], m[2], m[3]);
		}
		try {
			yes = !!Scripting.evalTwineScript(e.expr.replace(/\\bpassage\\(\\)/g, JSON.stringify(s.screen)));
		} catch (x) { /* условие не считается — и в игре не сработает */ }
		if (yes && e.repeat) {
			setup.kkHold[e.name] = 'soon';
		} else if (yes) {
			v.sgEvents = v.sgEvents || {};
			v.sgEvents[e.name] = {done: 1};
		}
	});
	if (N && s.net) {
		N.connect(s.net.url);
	}
};`;

export function tryStory(story: Story, {event, net, screen, setup}: TryOptions): Story {
	const events = story.passages
		.filter(p => isEvent(p) && p.name !== event)
		.map(p => ({head: eventOf(p.text), name: p.name}))
		.filter(e => e.head?.expr)
		.map(e => ({expr: e.head!.expr, name: e.name, repeat: e.head!.repeat}));
	const s = {...setup, events, net, screen};
	const first = {...story.passages[0], id: 'kk-try', name: startName, tags: ['nobr'], text: `<<run setup.kkTry()>><<goto ${JSON.stringify(screen)}>>`};
	const repeats = new Set(events.filter(e => e.repeat).map(e => e.name));
	const passages = story.passages.map(p =>
		p.name === event
			? {...p, text: p.text.replace(/(<<sg-event\s[^>]*?)\bdelay\s+\d+(?:[.,]\d+)?/, '$1delay 1')}
			: repeats.has(p.name)
			? {...p, text: gated(p.name, p.text)}
			: p
	);

	// «<» — чтобы «</script>» в тексте условия не закрыл страницу.
	return {...story, passages: [first, ...passages], script: `${story.script}\nwindow.kkSetup = ${JSON.stringify(s).replace(/</g, '\\u003c')};${script}`, startPassage: 'kk-try'};
}
