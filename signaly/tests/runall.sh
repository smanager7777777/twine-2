#!/bin/bash
# Все проверки подряд (сессия 27; сессия 30 — sstv-play, electron-sstv; сессия 32 — electron-app; сессия 33 — electron-app-forms; сессия 34 — electron-app-t3b; сессия 35 — electron-app-t4; сессия 36 — electron-app-t5; сессия 37 — electron-app-t6; сессия 38 — electron-app-t7; сессия 39 — electron-app-t8; сессия 40 — electron-app-t9, test-terminal-play; сессия 41 — real-phone-play; electron-app-t9 и electron-sstv дополнены). Итог — /tmp/run/summary.txt
# Старые шаблоны: for c in a8b24b6~2 64321cf 5e0afed 30462fa 60c483a fa0a506 b6203c6 2e57ad0 b633a9d 8b80f1a c6bc328 4b9ae32;
#   do git show $c:signaly/template/27_03_2025.twee > /tmp/run/t-${c/\~/_}.twee; done
# Перед запуском: npx tsc -p signaly/tools/tsconfig.json (.signaly-tools — нужен наборам игры), сборка программы в electron-build.
# twine-2 (Р1, 02.12.2026): папка клона; другая — SG_REPO=/путь bash runall.sh (копию скрипта можно запускать откуда угодно)
cd "${SG_REPO:-/home/claude/twine-2}" || exit 1
PW=/opt/npm-tools/node_modules/playwright
SH=/opt/npm-tools/node_modules/sharp
T=signaly/template/27_03_2025.twee
M=/tmp/run/media
# Терминал-12: BUDGET=400 bash runall.sh — кусками (вызов — до 10 мин): прошедшие пропускаются, через BUDGET секунд новые наборы не
# начинаются; повторять до «ВСЁ ПРОШЛО». Начать заново — rm /tmp/run/summary.txt. Без BUDGET — всё подряд, как раньше.
[ -n "$BUDGET" ] && [ -d $M ] || rm -rf $M; mkdir -p $M /tmp/run/logs /tmp/run/shots
python3 signaly/tests/make_placeholder_media.py signaly/template/media-list.txt $M >/dev/null
[ -f /tmp/run/package/fonts/DSEG7-Classic/DSEG7Classic-Regular.woff2 ] || (cd /tmp/run && npm pack dseg >/dev/null 2>&1 && tar xzf dseg-*.tgz)
cp /tmp/run/package/fonts/DSEG7-Classic/DSEG7Classic-Regular.woff2 $M/media/fonts/DSEG7Classic-Regular.woff2
S=/tmp/run/summary.txt; [ -n "$BUDGET" ] && touch $S || : > $S
T0=$(date +%s); LEFT=0
res() { # имя лог
  local ok=$(grep -c '^OK' $2); local fail=$(grep -c '^FAIL' $2); local tail=$(tail -2 $2 | tr '\n' ' ')
  # набор, упавший посреди (нет итоговой строки), раньше выглядел как «FAIL=0» (так пропускали hack-play)
  tail -5 $2 | grep -q 'ВСЁ ХОРОШО' || tail -5 $2 | grep -Eq '(^| )([0-9]+)/\2 ' || { [ "$fail" = 0 ] && fail=УПАЛ; }
  sed -i "/^${1%% *}[: (]/d" $S   # имя без «(попыток N)»: иначе прежняя строка упавшего набора оставалась и после удачного повтора
  echo "$1: OK=$ok FAIL=$fail | $tail" >> $S
}
skip() { # имя: в режиме BUDGET — прошёл или время вышло
  [ -n "$BUDGET" ] || return 1
  grep -q "^$1[: (].*FAIL=0 " $S && return 0
  [ $(( $(date +%s) - T0 )) -gt $BUDGET ] && { LEFT=$((LEFT + 1)); return 0; }
  return 1
}
node signaly/tests/publish-twee.mjs $T $M/game.html > /dev/null
game() { local name=$1; shift; skip $name && return; timeout 900 node signaly/tests/$name.mjs "$@" > /tmp/run/logs/$name.log 2>&1; res $name /tmp/run/logs/$name.log; }
game template-play $M/game.html $PW /tmp/run/shots
game blocks-play $T $M $PW
# Шаг 7.2: музыка шаблона ушла из StoryInit — «стало» для звуков наборов — шаблон сессии 26.
game sounds-play /tmp/run/t-c6bc328.twee /tmp/run/t-4b9ae32.twee $M $PW
game timers-play $T $M $PW
game logic-play $T $M $PW
game actions-play /tmp/run/t-64321cf.twee $T $M $PW
game keys-play /tmp/run/t-5e0afed.twee $T $M $PW
game codes-play /tmp/run/t-30462fa.twee $T $M $PW
game events-play $T $M $PW
game ticker-play $T $M $PW
game screens-play $T $M $PW
game access-play $T $M $PW
game articles-play $T $M $PW
# Терминал-07 (движок 38): блок «Раскрытие» <<sg-published>>; Терминал-08 (движок 39) — по разделам 860, плеер записи (Т70-6), 836.
game published-play $T $M $PW
# Экспресс Т14 (движок 43): мостик <<sg-bridge>> — разделы плитками, плакаты; сводка главы по щелчку на цикл
game bridge-play $T $M $PW /tmp/run/shots
# Экспресс Т17 (движок 45): каскад поломок <<sg-cascade>>
game cascade-play $T $M $PW /tmp/run/shots
# Экспресс Т20 (движок 47): финальное меню и решение
game finale-play $T $M $PW /tmp/run/shots
# Экспресс С3-7 (движок 71): терминал и ассистент из колонок говорят по очереди, музыка тише
game assist-play $T $M $PW
# Экспресс Т28 (движок 62): каналы камеры (веб-камера, телефоны, ролики), время взлома и помощь коллеги
game channels-play $T $M $PW /tmp/run/shots
# Экспресс Т27 (движок 61): письма игроков, «цвета», финал на телефонах
game letters-play $T $M $PW /tmp/run/shots
# Экспресс Т18 (движок 48): отсеки на терминале, запрос персонажу
game rooms-play $T $M $PW /tmp/run/shots
# Экспресс Т22 (движок 51): порицание, музыка сцены, синтез
game scenes-play $T $M $PW /tmp/run/shots
# Экспресс Т26 (движок 59): полоса объявления по рамке терминала и вне кнопок, синтез — текст и QR рядом
game say-line-play $T $M $PW /tmp/run/shots
# Экспресс Т23 (движок 52): объявления, речь с телефонов, таймер
game announce-play $T $M $PW /tmp/run/shots
# Экспресс Т25 (движок 54): очередь у терминала, голосование за музыку, блокировка приложений, «сбой не устранён»
game queue-play $T $M $PW /tmp/run/shots
# Экспресс Т16 (движок 46): конец дня, интерлюдия, экран главы
game day-play $T $M $PW /tmp/run/shots
# Конструктор-02 (движок 66): детали вместо кода — запись, «как будто пришло», «каждый раз заново», «один раз», «после видео», отметки, музыка.
game details-play $T $M $PW
# Конструктор-03 (движок 67): список сообщений, шкала, бегущий список имён, слово по номеру, «плитка мигает, когда».
game details2-play $T $M $PW
# Конструктор-04 (движок 68): тишина, входящие записи, экран нельзя перебивать, экспедиция, решение заново
game details3-play $T $M $PW
# Конструктор-05 (движок 69): «случайно», пульс, надпись вместо файла картинки, объявление из события.
game details4-play $T $M $PW
game first-play $T $M $PW ""
game list-play $T $M $PW ""
game hack-play $T $M $PW ""
game camera-play $T $M $PW $SH "" ""
game step54-play $T $M $PW $SH "" ""
game step6-play $T $M $PW ""
game step6b-play $T $M $PW ""
game step25-play $T $M $PW ""
game music-play $T $M $PW /tmp/run/shots
game radio-play $T $M $PW /tmp/run/shots
game air-play $T $M $PW /tmp/run/shots
game reverse-play $T $M $PW /tmp/run/shots
game sstv-play $T $M $PW $SH /tmp/run/shots
game net-play $T $M $PW /home/claude/signaly-app
game test-terminal-play $PW /home/claude/signaly-app
# Сессия 41: настоящие телефоны (приложение игрока signaly-app, dist/www — node tools/build.mjs в клоне)
game real-phone-play $PW /home/claude/signaly-app
[ -n "$BUDGET" ] || echo "--- программа" >> $S
el() { local name=$1 tw=$2
  skip $name && return
  for try in 1 2; do
    TWEE=$tw MEDIA=$M SHOT=/tmp/run/shots/$name.png OUT=/tmp/run/out timeout 900 xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/$name.mjs $PW > /tmp/run/logs/$name.log 2>&1
    grep -q "ВСЁ ХОРОШО\|^\([0-9]*\)/\1 " /tmp/run/logs/$name.log && break
    tail -3 /tmp/run/logs/$name.log | grep -q "проверок пройдено" && ! grep -q "^FAIL" /tmp/run/logs/$name.log && break
  done
  res "$name (попыток $try)" /tmp/run/logs/$name.log
}
mkdir -p /tmp/run/out
el electron-smoke /tmp/run/t-a8b24b6_2.twee
el electron-logic $T
el electron-actions /tmp/run/t-64321cf.twee
el electron-keys /tmp/run/t-5e0afed.twee
el electron-codes /tmp/run/t-30462fa.twee
el electron-events /tmp/run/t-60c483a.twee
el electron-ticker $T
el electron-screens $T
el electron-access $T
el electron-articles $T
el electron-first $T
el electron-list $T
el electron-hack /tmp/run/t-fa0a506.twee
el electron-camera /tmp/run/t-b6203c6.twee
el electron-step54 /tmp/run/t-2e57ad0.twee
el electron-step6 /tmp/run/t-b633a9d.twee
el electron-step6b /tmp/run/t-8b80f1a.twee
el electron-step25 $T
el electron-music /tmp/run/t-4b9ae32.twee
el electron-radio /tmp/run/t-4b9ae32.twee
el electron-air $T
el electron-reverse $T
el electron-sstv $T
el electron-net $T
el electron-app $T
el electron-app-forms $T
el electron-app-t3b $T
el electron-app-t4 $T
el electron-app-t5 $T
el electron-app-t6 $T
el electron-app-t7 $T
el electron-app-t8 $T
el electron-app-t9 $T
# Терминал-01 (К0): формы механик П25–П31 — «Мини-игры», кнопки у кода, шпионаж персонажа, «Опубликовать пакет»
el electron-app-t01 $T
# Терминал-03: поля П35, шпионаж, взлом, шкала; пакет — из последнего релиза signaly-app (signaly/tools/app-pack.mjs)
el electron-app-t03 $T
# Терминал-04: звуки «напоминание» и «Прочтено», коды настроек, «в Функциях», иконки меню 9×9
el electron-app-t04 $T
# Терминал-05: поля К3-в — правила, голос проверки звука, «Голосовой ввод», «громко», инструменты иконок; старые коды настроек
el electron-app-t05 $T
# Терминал-06: «шёпот», «Образец текста», радио телефона в пакете (только mp3, «добавьте mp3»)
el electron-app-t06 $T
el electron-app-t07 $T
# Терминал-08 (движок 39): раздел и имя на экранах у сюжетного файла (860), «Раскрытие» по разделам
el electron-app-t08 $T
# Терминал-09 (К6-а): окно «Задания» — задания ЗДН (П-138), действие «Задание», «Проверка», пакет
el electron-app-t09 $T
# Терминал-10 (К6-б): «Назначение и влияние», группы по главам, «Копировать» (П-140; Т79-5 б, 7 а)
el electron-app-t10 $T
# Терминал-11 (поля П49–П51, Т81-1…6, «С телефонов»): движок 40.
el electron-app-t11 $T
# Терминал-12: поля П52, срок «не позже» для главы, «Чьё», «Благодарность» — сигнал и фраза
el electron-app-t12 $T
# Терминал-13 (движок 42): предметы ИНВ в форме кода и в иконках, сроки файлов и цепочки, снимок «Благодарности»
el electron-app-t13 $T
el electron-app-t19 $T
# Экспресс Т25: планшеты, каскад, предмет на бейдж, ознакомительный пакет, голосование в «Музыке»
el electron-app-t25 $T
# Экспресс Т27: письмо, «вопрос и четыре варианта», «камеры вместе», {роль}, финал
el electron-app-t27 $T
el electron-app-t28 $T
# Экспресс С3-4 (движок 70): свет — вкладка, действие телефона и экрана, «Карта занятости»
el electron-app-t34 $T
# Экспресс Т24: путь автора с нуля, «Карта занятости»
el electron-path $T
if [ -n "$BUDGET" ]; then
  grep -v 'FAIL=0 ' $S
  [ $LEFT = 0 ] && ! grep -qv 'FAIL=0 ' $S && echo "ВСЁ ПРОШЛО ($(grep -c 'FAIL=0 ' $S))" || echo "осталось наборов: $LEFT"
else
  echo DONE >> $S
fi
