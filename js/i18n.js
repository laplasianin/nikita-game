// Языки. Исходные тексты русские, здесь пары «русский | English | Español». Переводится в момент вывода.
const LANGS = ['ru', 'en', 'es'], LANG_N = { ru: 'РУ', en: 'ENG', es: 'ESP' };
let lang = 'ru'; try { const l = localStorage.getItem('nikita-lang'); if (LANGS.includes(l)) lang = l; } catch (e) { /* без сохранений */ }
const TR = {}, trMemo = {};
for (const row of `
Ушанка|Ushanka hat|Gorro ruso
Корона двора|Crown of the 'hood|Corona del barrio
Каска Валерия|Valery's hard hat|Casco de Valerio
Венок|Flower wreath|Corona de flores
Утка на голове|Duck on your head|Pato en la cabeza
Предгорье|The Foothills|Al pie del monte
← → идти. ПРОБЕЛ прыгать: чем дольше держишь, тем выше|← → to walk. SPACE to jump: hold longer, fly higher|← → andar. ESPACIO saltar: cuanto más aprietas, más alto
Один уже тут! Эй, ты с моих шорт!|Found one! Hey, you're from my shorts!|¡Aquí hay uno! ¡Eh, tú eres de mis pantalones!
[X] ударить по струнам. Кто услышал, тот пляшет|[X] to strum. Whoever hears it, dances|[X] tocar la guitarra. Quien la oye, baila
Пляшущий козёл пружинит лучше батута|A dancing goat beats any trampoline|Una cabra bailando rebota más que un trampolín
Бей по струнам, когда нота внизу экрана вспыхнет: волна будет больше|Strum when the note at the bottom flashes: the wave gets bigger|Toca cuando brille la nota de abajo: la onda será mayor
Гражданин! С гитарой в горах НЕ ПОЛОЖЕНО!|Citizen! Guitars in the mountains are NOT PERMITTED!|¡Ciudadano! ¡Guitarras en la montaña, PROHIBIDO!
[C] глотнуть бальзама. Всё, что мерещится, станет настоящим|[C] to sip some balsam. Whatever you imagine becomes real|[C] un trago de bálsamo. Lo que imaginas se vuelve real
Розовые ленивцы держали меня за ноги. Нормально.|Pink sloths were holding my feet. Totally normal.|Unos perezosos rosas me sujetaban los pies. Normal.
О, пещера. И комбик. Кто оставляет комбик у пещеры?|Oh, a cave. And an amp. Who leaves an amp by a cave?|Anda, una cueva. Y un ampli. ¿Quién deja un ampli aquí?
Пещера без каски|Hard Hat Required|Cueva sin casco
Темно? Играй. Звук освещает стены|Dark? Play. Sound lights up the walls|¿Oscuro? Toca. El sonido ilumina las paredes
Кристаллы любят минор. Сыграй рядом|Crystals love a minor key. Play next to them|A los cristales les va el tono menor. Toca cerca
Стоять! В пещеру только В КАСКЕ и по записи!|Halt! Cave entry only WITH A HARD HAT and by appointment!|¡Alto! ¡A la cueva solo CON CASCO y con cita previa!
Блоки слушают барабан: меняются каждые 4 доли|Blocks obey the drum: they swap every 4 beats|Los bloques siguen el tambor: cambian cada 4 tiempos
Мыши тоже умеют плясать. И пружинить|Bats can dance too. And bounce|Los murciélagos también bailan. Y rebotan
Голова кружится. То ли высота, то ли бальзам.|My head's spinning. It's the altitude. Or the balsam.|Me da vueltas la cabeza. O es la altura o el bálsamo.
Холодом тянет. И кто-то поёт йодлем.|Chilly in here. And someone is yodelling.|Qué fresquito. Y alguien canta a la tirolesa.
Ледник|The Glacier|El glaciar
В шортах на ледник. Классика.|Shorts on a glacier. Classic.|En pantalón corto al glaciar. Un clásico.
Йети глуховат: бей по струнам несколько раз. Зато пружинит до небес|Yetis are hard of hearing: strum several times. Worth it for the bounce|El yeti es algo sordo: toca varias veces. Eso sí, rebota hasta el cielo
Ветер дует порывами. Стой и жди или прыгай вместе с ним|The wind comes in gusts. Wait it out or jump along with it|El viento va a ráfagas. Espera o salta con él
ТСС! Не шуметь! ЛАВИНООПАСНО!|SHH! Quiet! AVALANCHE RISK!|¡CHIST! ¡Silencio! ¡PELIGRO DE ALUD!
НЕ ШУМЕТЬ! ЛАВИНА! Ни в коем случае не трогать козла|QUIET! AVALANCHE! Do not touch the goat under any circumstances|¡SILENCIO! ¡ALUD! No tocar la cabra bajo ningún concepto
Памятка наезднику. Камни: короткий прыжок. Ямы: длинный|Rider's guide. Rocks: short hop. Pits: long jump|Guía del jinete. Rocas: salto corto. Fosos: salto largo
Козёл, ты лучший. Приходи на вечеринку.|Goat, you're the best. Come to the party.|Cabra, eres la mejor. Vente a la fiesta.
Роща Тихая-Но-Не-Очень|The Not-So-Quiet Grove|Bosque No-Tan-Tranquilo
Ёж сверху колючий. Сначала музыка, потом прыжки|Hedgehogs are prickly on top. Music first, jumping later|El erizo pincha por arriba. Primero música, luego saltos
Рыжий гриб пружинит всегда. Уже наплясался|The orange mushroom always bounces. It's done with dancing|La seta naranja siempre rebota. Ya bailó bastante
Лесопилка. Пилы музыку не любят: обходи|Sawmill. Saws don't care for music: go around|Aserradero. A las sierras no les gusta la música: esquiva
Песенные врата. Три удара В ТАКТ подряд|Song gate. Three strums ON THE BEAT in a row|Puerta musical. Tres toques seguidos A COMPÁS
Там впереди что-то тарахтит. И пахнет регламентом.|Something's rattling up ahead. And it smells of regulations.|Algo traquetea ahí delante. Y huele a reglamento.
Страна Похмелья|Hangover Land|El País de la Resaca
Я прилёг на минутку. Почему небо смотрит на меня?|I lay down for a minute. Why is the sky staring at me?|Me tumbé un minuto. ¿Por qué me mira el cielo?
Портал меняет пол и потолок. Наверху всё как внизу|Portals swap floor and ceiling. Up works just like down|El portal cambia suelo y techo. Arriba es como abajo
Чёртик стесняется. Отвернись, дождись и бей|The imp is shy. Turn away, wait, then strum|El diablillo es tímido. Date la vuelta, espera y toca
Белочка? Настоящая? Или та самая?|A squirrel? A real one? Or THE squirrel?|¿Una ardilla? ¿De verdad? ¿O es ESA ardilla?
Последний подъём|The Final Climb|La última subida
Дальше только с разбега: прыжок, прыжок, РЫВОК|Big run-up needed: jump, jump, DASH|Aquí con carrerilla: salto, salto, IMPULSO
Ледорубы: прыгай от стены к стене|Ice axes: jump from wall to wall|Piolets: salta de pared en pared
Тишина такая, что слышно, как гора храпит. Сейчас исправим.|So quiet you can hear the mountain snore. Let's fix that.|Tanto silencio que se oye roncar a la montaña. Ahora lo arreglo.
Каска Валерия: в прыжке жми ВНИЗ. Пол проломится|Valery's hard hat: press DOWN in mid-air. The floor will give way|Casco de Valerio: pulsa ABAJO en el aire. El suelo cederá
Пахнет «Изабеллой» шестьдесят восьмого. И она... поднимается?!|Smells like a '68 red. And it's... rising?!|Huele a tinto del 68. Y está... ¡¿subiendo?!
Винный погреб|The Wine Cellar|La bodega
Санаторий «Вершина». Ключи у завхоза. Завхоз на обходе|Summit Sanatorium. The caretaker has the keys. The caretaker is out|Sanatorio «La Cumbre». Las llaves, el conserje. El conserje, de ronda
Процедурная. Заперто. Ключ наверху, у часов|Treatment room. Locked. The key is upstairs, by the clock|Sala de curas. Cerrado. La llave está arriba, junto al reloj
ВНИЗ + прыжок: спуститься сквозь тонкий пол|DOWN + jump: drop through a thin floor|ABAJO + salto: bajar por el suelo fino
Рычаг за стеклом. Долети до него молнией: держи [X] и отпусти|The lever is out of reach. Hit it with lightning: hold [X], then let go|La palanca queda lejos. Dale con el rayo: mantén [X] y suelta
Красное и синее меняются местами. Второй ключ внизу, под холлом|Red and blue swap places. The second key is below the main hall|Rojo y azul se turnan. La segunda llave está bajo el vestíbulo
Табличка: «Завхоз. Приём с 9 до 9:05».|A sign: "Caretaker. Open from 9:00 to 9:05".|Un cartel: «Conserje. Atención de 9:00 a 9:05».
Санаторий «Вершина»|Summit Sanatorium|Sanatorio «La Cumbre»
Инспектор Валерий|Inspector Valery|Inspector Valerio
Диджей Нетопырь|DJ Batface|DJ Murciélago
Степаныч, завхоз|Stepanych, Caretaker|Stepánich, conserje
Белочка|The Squirrel|La Ardilla
Вершина. Тихий час|The Summit. Quiet Hours|La cumbre. Hora de silencio
Тихая роща|The Quiet Grove|Bosque tranquilo
Гора Аркадьевна|Madame Mountain|Doña Montaña
Не положено!|Not permitted!|¡Prohibido!
А каска где?!|Where's your helmet?!|¡¿Y el casco?!
Это вообще-то опасно!|This is dangerous, actually!|¡Esto es peligroso!
Я буду жаловаться!|I'll file a complaint!|¡Pondré una queja!
По инструкции нельзя!|Against the rules!|¡Va contra las normas!
Вы нарушаете!|That's a violation!|¡Eso es infracción!
Вообще-то...|Well, actually...|En realidad...
Где пропуск?!|Where's your pass?!|¡¿Y el pase?!
Хэй!|Hey!|¡Hey!
Давай ещё!|Encore!|¡Otra, otra!
Огонь!|Fire!|¡Qué temazo!
Ля минор!|A minor!|¡La menor!
Пляшем!|Let's dance!|¡A bailar!
Во даёт!|Look at him go!|¡Menudo crack!
Громче!|Louder!|¡Más alto!
Поднос держит!|The tray blocks it!|¡La bandeja lo para!
Со спины зайди!|Try from behind!|¡Prueba por detrás!
Не слышу! Ла-ла-ла!|Can't hear you! La-la-la!|¡No oigo! ¡La-la-la!
А вежливо?|How rude!|¡Qué modales!
Бахилы!|Shoe covers!|¡Cubrezapatos!
Куда по мытому?!|I just mopped there!|¡Que está fregado!
Приём окончен!|We're closed!|¡Está cerrado!
Ключ!|Key!|¡Llave!
Привал!|Camp!|¡Descanso!
Мееее!|Baaaa!|¡Beeee!
Мимо такта!|Off beat!|¡Fuera de compás!
Фальшивите!|You're off-key!|¡Desafinas!
Полиция!|Police!|¡Policía!
Я на вас в ЖЭК!|I'll tell the landlord!|¡Llamo al casero!
Дети спят!|Kids are sleeping!|¡Los niños duermen!
Музыкант!..|Some musician!..|¡Vaya músico!..
Сколько можно?!|Enough already?!|¡¿Hasta cuándo?!
А это что за шум?..|What's that noise?..|¿Y ese ruido?..
ОДИННАДЦАТЬ ЧАСОВ!!!|IT'S ELEVEN O'CLOCK!!!|¡¡¡SON LAS ONCE!!!
ИГРАЙ В ТАКТ!|PLAY ON THE BEAT!|¡TOCA A COMPÁS!
В точку!|On the beat!|¡Clavado!
Ай!|Ouch!|¡Ay!
Я при исполнении!|I'm on duty!|¡Estoy de servicio!
Пройдёмте!|Come with me!|¡Acompáñeme!
По регламенту!|By the book!|¡Según el reglamento!
Освободить склон!|Clear the slope!|¡Despejen la ladera!
Ой, регламент...|Ow, my regulations...|Ay, mi reglamento...
ОТКАЗАНО|DENIED|DENEGADO
ОГЛУШЁН! БЕЙ!|STUNNED! STRUM!|¡ATURDIDO! ¡TOCA!
ДРОП!|DROP!|¡DROP!
ЭКВАЛАЙЗЕР!|EQUALIZER!|¡ECUALIZADOR!
Чего? Не слышу!|What? Can't hear you!|¿Qué? ¡No oigo!
Громче говори!|Speak up!|¡Habla más alto!
Наушники у меня!|I've got earmuffs on!|¡Llevo orejeras!
Наушники!!!|My earmuffs!!!|¡¡¡Mis orejeras!!!
Где-то были запасные...|I had a spare pair...|Tenía otras por ahí...
СВЕРХУ! ПРЫЖОК + ВНИЗ!|FROM ABOVE! JUMP + DOWN!|¡DESDE ARRIBA! ¡SALTO + ABAJO!
СЛЫШИТ! БЕЙ!|HE CAN HEAR! STRUM!|¡YA OYE! ¡TOCA!
Обозналушки!|Wrong squirrel!|¡Esa no era!
ПЕРЕВОРОТ!|FLIP!|¡VUELTA!
Трезвому не разобрать. Настоящая не мигает|Hard to tell when sober. The real one doesn't flicker|Sobrio no se distingue. La real no parpadea
Стоять! Инспектор Валерий, отдел тишины и порядка.|Halt! Inspector Valery, Department of Peace and Quiet.|¡Alto! Inspector Valerio, departamento de orden y silencio.
Валера, какой отдел? Это лес.|Valery, what department? This is a forest.|Valerio, ¿qué departamento? Esto es un bosque.
Гитара без чехла! Шорты без ленивцев! ИЗЫМАЮ ВСЁ!|Guitar without a case! Shorts without sloths! CONFISCATED!|¡Guitarra sin funda! ¡Pantalones sin perezosos! ¡CONFISCADO TODO!
Знаете... я ведь в школе на барабанах играл.|You know... I used to play drums at school.|Sabe... yo en el cole tocaba la batería.
Валера! Да ты же ритм-секция!|Valery! You're a whole rhythm section!|¡Valerio! ¡Pero si eres la sección rítmica!
Возьмите каску. Ей можно ПОЛЫ ЛОМАТЬ. Регламент я беру на себя.|Take the hard hat. It can SMASH FLOORS. I'll handle the regulations.|Tome el casco. Sirve para ROMPER SUELOS. Del reglamento me ocupo yo.
Йо-йо! Кто заказывал живую музыку? НИКТО!|Yo-yo! Who ordered live music? NOBODY!|¡Yo-yo! ¿Quién pidió música en vivo? ¡NADIE!
Братан, у тебя одна и та же бочка третий час.|Bro, that's been the same kick drum for three hours.|Tío, llevas tres horas con el mismo bombo.
Это МИНИМАЛ, деревня! Лови пластинку!|It's MINIMAL, you peasant! Catch this record!|¡Es MINIMAL, paleto! ¡Toma vinilo!
Окей... это было свежо. Живой инструмент. Кто бы мог подумать.|Okay... that was fresh. A live instrument. Who would've thought.|Vale... eso ha molado. Un instrumento de verdad. Quién lo diría.
Приходи на вершину. Только без минимала.|Come up to the summit. Just leave the minimal at home.|Sube a la cumbre. Pero sin minimal.
Держи мои запасные крылья. Прыгай дважды, бро.|Take my spare wings. Jump twice, bro.|Toma mis alas de repuesto. Salta dos veces, bro.
Кто по мытому?! У нас ТИХИЙ ЧАС!|Who's walking on my clean floor?! It's QUIET HOURS!|¡¿Quién pisa lo fregado?! ¡Es la HORA DE SILENCIO!
Степаныч, я ключи вернуть.|Stepanych, I came to return the keys.|Stepánich, vengo a devolver las llaves.
Чего? Не слышу! Наушники! Производственный шум!|What? Can't hear you! Earmuffs! Workplace noise!|¿Qué? ¡No oigo! ¡Orejeras! ¡Ruido laboral!
Ой... А что это за красота играет? Я тридцать лет в наушниках...|Oh... What is that lovely sound? I've worn these for thirty years...|Uy... ¿Qué es eso tan bonito? Treinta años con orejeras...
Это ля минор, Степаныч.|That's A minor, Stepanych.|Eso es la menor, Stepánich.
Бери ледорубы со склада. По стенам лазить. Под роспись!|Take the ice axes from storage. For climbing walls. Sign here!|Llévate los piolets del almacén. Para trepar paredes. ¡Firma aquí!
Привет, Никита. Узнал? Я та самая. БЕЛОЧКА.|Hi, Nikita. Remember me? I visit people after one party too many.|Hola, Nikita. ¿Te acuerdas? Soy la que viene tras una fiesta de más.
Я же пил только на травах!|But I only drank the herbal stuff!|¡Pero si solo bebí de hierbas!
Все так говорят. Нас тут, кстати, несколько. Или одна?|That's what they all say. There are several of us, by the way. Or one?|Eso dicen todos. Por cierto, somos varias. ¿O una sola?
Ладно, ладно. Ты вроде весёлый, а не грустный. К таким я просто в гости.|Fine, fine. You're the happy kind, not the sad kind. I just drop by for a chat.|Vale, vale. Tú eres de los alegres, no de los tristes. Solo vengo de visita.
Тогда приходи на вечеринку. С орешками.|Then come to the party. Bring nuts.|Pues vente a la fiesta. Y trae nueces.
Держи кроссовки. Бегаю в них по потолку и по чужим головам.|Take my sneakers. I run on ceilings in them. And inside people's heads.|Toma mis zapatillas. Con ellas corro por techos y cabezas ajenas.
Вершина! Ленивцы! Есть кто живой?|The summit! Sloths! Anybody home?|¡La cumbre! ¡Perezosos! ¿Hay alguien?
Ладно. Сыграю погромче, сами выйдут.|Fine. I'll play louder, they'll come out.|Bueno. Toco más fuerte y ya saldrán.
МОЛОДОЙ ЧЕЛОВЕК!|YOUNG MAN!|¡JOVENCITO!
Гора... разговаривает? После белочки уже не удивляюсь.|A talking... mountain? After the squirrel, nothing surprises me.|¿Una montaña... que habla? Tras la ardilla ya nada me sorprende.
ОДИННАДЦАТЬ ЧАСОВ ВЕЧЕРА! У меня режим! У меня лавины по расписанию!|ELEVEN AT NIGHT! I have a routine! I have avalanches scheduled!|¡LAS ONCE DE LA NOCHE! ¡Tengo mis horarios! ¡Tengo aludes programados!
Аркадьевна, один аккорд. Ну максимум три.|Ma'am, just one chord. Three at most.|Doña, un acorde. Tres como mucho.
Стоп. Стоп-стоп-стоп.|Stop. Stop-stop-stop.|Para. Para, para, para.
...А «Ой, то не вечер» знаете?|...Do you happen to know any old folk songs?|...¿Y se sabe alguna canción de las de antes?
Аркадьевна! Обижаете. В какой тональности?|Ma'am! I'm insulted. In what key?|¡Doña! Me ofende. ¿En qué tono?
В соседской! Я эти двести миллионов лет ТИХО сидела!|In the neighbourly one! I've been QUIET for two hundred million years!|¡En tono de vecina! ¡Llevo doscientos millones de años CALLADA!
О, шорты пришли. Мы тут на бабушке загораем.|Oh, the shorts are here. We're sunbathing on granny.|Anda, los pantalones. Aquí, tomando el sol en la abuela.
Зови всех. Тихий час ОТМЕНЯЕТСЯ!|Call everyone. Quiet hours are CANCELLED!|Llama a todos. ¡La hora de silencio queda ANULADA!
В прыжке жми ВНИЗ: удар оземь ломает треснувшие полы|Press DOWN in mid-air: a ground slam breaks cracked floors|Pulsa ABAJO en el aire: el golpe rompe suelos agrietados
Крылья Нетопыря|Batface's Wings|Alas de murciélago
Второй прыжок прямо в воздухе|A second jump in mid-air|Un segundo salto en el aire
Ледорубы|Ice Axes|Piolets
Прижмись к стене и прыгай: полезешь куда угодно|Press against a wall and jump: climb anything|Pégate a la pared y salta: treparás lo que sea
Кроссовки Белочки|Squirrel Sneakers|Zapatillas de Ardilla
[Shift] рывок. Сквозь врагов можно|[Shift] to dash. Straight through enemies, too|[Shift] impulso. También a través de enemigos
Медиатор-молния|Lightning Pick|Púa relámpago
Держи [X] и отпусти: соло летит далеко|Hold [X] and let go: the solo flies far|Mantén [X] y suelta: el solo llega lejos
Никита|Nikita|Nikita
Степаныч|Stepanych|Stepánich
Козёл Борис|Boris the Goat|Boris el Chivo
Дед Мороз Иваныч|Old Man Frost|Don Escarcha
Ленивец|Sloth|Perezoso
Рассольчик!|Pickle juice!|¡Caldo de pepinillo!
Ну ма-а-ам!|But mo-o-om!|¡Jo, mamá!
Нашёл...|Found me...|Me pillaste...
Я ещё спал!|I was asleep!|¡Estaba durmiendo!
Ладно, иду|Okay, coming|Vale, ya voy
Не толкайся!|Don't push!|¡No empujes!
Два шампура съел: сердце стало больше!|Two kebabs down: my heart grew bigger!|Dos brochetas: ¡me ha crecido el corazón!
Секретный шашлык! Ещё один такой, и прибавится сердце.|A secret kebab! One more like this and I gain a heart.|¡Brocheta secreta! Una más y gano un corazón.
Рассол про запас спас!|Saved by the spare pickle juice!|¡Salvado por el caldo de reserva!
Дворовый виртуоз!|Backyard virtuoso!|¡Virtuoso del barrio!
Соседи плачут!|Neighbours in tears!|¡Los vecinos lloran!
Легенда подъезда!|Stairwell legend!|¡Leyenda del portal!
Пусто...|Empty...|Vacía...
Перебор!|Too much!|¡Te pasaste!
Хорошо пошёл!|Smooth!|¡Qué bien entra!
Травы, витамины...|Herbs, vitamins...|Hierbas, vitaminas...
Горы стали ближе|Mountains look closer|Qué cerca está el monte
Я его еле тронул! ПОГНАЛИ, РОГАТЫЙ!|I barely touched him! GIDDY UP, HORNS!|¡Si apenas lo toqué! ¡ARREA, CUERNOS!
Следующий номер программы!|Next act on the bill!|¡Siguiente número!
Не расходимся!|Don't go anywhere!|¡Que nadie se vaya!
Ещё песню? Легко!|Another song? Easy!|¿Otra canción? ¡Fácil!
Последняя. Самая громкая.|Last one. The loudest one.|La última. La más ruidosa.
СПАСИБО! ВЫ ЛУЧШИЕ!|THANK YOU! YOU'RE THE BEST!|¡GRACIAS! ¡SOIS LOS MEJORES!
Дальше|Continue|Seguir
К началу лагеря|Back to camp entrance|A la entrada
Начать бой заново|Restart the fight|Reiniciar combate
К костру|Back to campfire|A la hoguera
Уйти со сцены|Leave the stage|Dejar el escenario
На карту|To the map|Al mapa
Звук: выкл|Sound: off|Sonido: no
Звук: вкл|Sound: on|Sonido: sí
Язык: |Language: |Idioma: 
Ик!|Hic!|¡Hip!
Трезвею...|Sobering up...|Se me pasa...
Прыгать надо было. Козёл обиделся.|Should have jumped. The goat is offended.|Había que saltar. La cabra se ha ofendido.
Снег. Везде. Даже в шортах. Ещё раз!|Snow. Everywhere. Even in my shorts. Again!|Nieve. Por todas partes. Hasta en los pantalones. ¡Otra vez!
Утонуть в вине... Мечта, но не сегодня.|Drowning in wine... A dream, but not today.|Ahogarse en vino... Un sueño, pero hoy no.
Возврат!|Returned!|¡Devuelto!
Похмелье №|Hangover #|Resaca n.
Аркадий, принеси рассольчику...|Bring me some pickle juice...|Que alguien traiga caldo...
Перекур|Break time|Descanso
← → идти  ПРОБЕЛ прыжок  [X] струны  [C] глоток|← → walk  SPACE jump  [X] strum  [C] sip|← → andar  ESPACIO saltar  [X] tocar  [C] trago
↓ в прыжке удар|↓ in air: slam|↓ en el aire: golpe
[Shift] рывок|[Shift] dash|[Shift] impulso
держать [X] соло|hold [X]: solo|mantén [X]: solo
 пром| tipsy| copas
Запасное сердце|Spare heart|Corazón extra
Плюс одно сердце навсегда|One more heart, forever|Un corazón más para siempre
Рюкзак под бальзам|Balsam backpack|Mochila de bálsamo
Плюс одна бутылка|One more bottle|Una botella más
Струны «Соседские»|"Angry Neighbour" strings|Cuerdas «Vecino Furioso»
Слышно на четверть дальше|Heard a quarter farther away|Se oyen un cuarto más lejos
Рассол про запас|Spare pickle juice|Caldo de reserva
Спасёт от удара или ямы. Есть: |Saves you from a hit or a pit. Owned: |Te salva de un golpe o foso. Tienes: 
Надето. Нажми, чтобы снять|Wearing it. Press to take off|Puesto. Pulsa para quitártelo
Твоё. Нажми, чтобы надеть|Yours. Press to put on|Es tuyo. Pulsa para ponértelo
Чисто для красоты|Purely for style|Puro estilo
Больше не продам. Самому надо.|No more for sale. I need some too.|No vendo más. Yo también necesito.
Не хватает: |You're short by |Te faltan 
. Медиаторы на деревьях не растут!|. Picks don't grow on trees!|. ¡Las púas no crecen en los árboles!
Бе-е-ерите, не пожалеете!|Ba-a-argain! You won't regret it!|¡Be-e-ena compra, no te arrepentirás!
Вам идёт. Мне бы не пошло, рога.|Suits you. Wouldn't suit me: horns.|Te queda bien. A mí no: los cuernos.
Лавка «У Бориса»|Boris's Shop|La tienda de Boris
есть|got it|ya está
надето|on|puesto
своё|yours|tuyo
ENTER взять   ESC уйти|ENTER buy   ESC leave|ENTER comprar   ESC salir
Иди в предгорье. Козлы там нервные, но музыкальные.|Go to the foothills. The goats are nervous but musical.|Ve al pie del monte. Las cabras son nerviosas, pero musicales.
В роще стоят песенные врата. Три раза В ТАКТ, и не торопись.|There's a song gate in the grove. Three times ON THE BEAT, no rush.|En el bosque hay una puerta musical. Tres veces A COMPÁS, sin prisa.
Инспектор ездит только прямо. Пусть сам найдёт стену.|The inspector only drives straight. Let him find the wall himself.|El inspector solo conduce recto. Que encuentre él la pared.
В пещере темно. Ударь по струнам: светлее станет.|It's dark in the cave. Strum and it gets brighter.|La cueva está oscura. Toca y habrá más luz.
В погребе шумит вино. Поднимается быстро, а ты поднимайся быстрее.|The wine is restless in the cellar. It rises fast, so rise faster.|En la bodega el vino anda revuelto. Sube rápido; tú sube más.
Нетопырь кидает пластинки. Возврат без чека: бей по струнам.|Batface throws records. No receipt needed for returns: just strum.|El murciélago lanza vinilos. Devolución sin tique: toca la guitarra.
На леднике не стой под сосульками. Я стоял. Теперь вот седой.|Don't stand under icicles. I did. Look how white I turned.|No te pongas bajo los carámbanos. Yo lo hice. Mira qué canas.
В санатории ищи шкаф с медиатором-молнией. Под холлом.|In the sanatorium, find the chest with the lightning pick. Below the hall.|En el sanatorio busca el cofre con la púa relámpago. Bajo el vestíbulo.
Степаныч не слышит из-за наушников. Прыгни ему на голову. По-дружески.|Stepanych can't hear with those earmuffs. Jump on his head. As a friend.|Stepánich no oye por las orejeras. Sáltale a la cabeza. Con cariño.
Если небо внизу, ты всё делаешь правильно.|If the sky is below you, you're doing it right.|Si el cielo está abajo, vas bien.
Настоящая белка не мигает. Глотни бальзама, сразу видно станет.|The real squirrel doesn't flicker. A sip of balsam makes it obvious.|La ardilla real no parpadea. Con un trago de bálsamo se ve claro.
Последний подъём. Там нужно всё, чему научился.|The final climb. You'll need everything you've learned.|La última subida. Necesitarás todo lo aprendido.
Аркадьевна строгая, но слух у неё идеальный.|Madame Mountain is strict, but she has perfect pitch.|Doña Montaña es estricta, pero tiene oído absoluto.
Все в сборе. Можно и помолчать. Шучу! Играй!|Everyone's here. We could sit in silence. Kidding! Play!|Ya estamos todos. Podríamos callar. ¡Es broma! ¡Toca!
Шапки, струны, рассол! Всё горное, всё честное!|Hats, strings, pickle juice! All local, all legit!|¡Gorros, cuerdas, caldo! ¡Todo de montaña, todo legal!
Медиаторы принимаю любые. Только не жёваные. Жую сам.|I take any picks. Just not chewed ones. I do my own chewing.|Acepto cualquier púa. Pero no mordida. De morder me encargo yo.
Составил график вечеринок. Ежедневно, с 22:00 до упора. Печать стоит.|I've drafted a party schedule. Daily, 10 PM till we drop. It's stamped.|He hecho el horario de fiestas. A diario, de 22:00 hasta caer. Sellado.
Песни у костра разрешены. Я проверил. Дважды. Под гитару.|Campfire songs are permitted. I checked. Twice. With a guitar.|Las canciones de hoguera se permiten. Lo comprobé. Dos veces. Cantando.
Засэмплил твой ля минор, бро. Летучие мыши плачут.|I sampled your A minor, bro. The bats are weeping.|He sampleado tu la menor, bro. Los murciélagos lloran.
Минимал я не бросил. Просто добавил в него аккорды. Все три.|I didn't quit minimal. I just added chords. All three.|No dejé el minimal. Solo le puse acordes. Los tres.
Наушники отдал внуку. Мне теперь всё интересно: вода капает! Снег скрипит!|Gave the earmuffs to my grandson. Everything's exciting now: drips! Crunchy snow!|Le di las orejeras a mi nieto. Todo me asombra: ¡gotea el agua! ¡Cruje la nieve!
Шашлык видел? Я его по тайникам заначил. Где пол треснул, там и ищи.|Seen the kebabs? I stashed them around. Look where the floor is cracked.|¿Has visto las brochetas? Las escondí. Busca donde el suelo esté agrietado.
Не бойся, я тут по приглашению. Орешек?|Relax, I was invited. Nut?|Tranquilo, vengo invitada. ¿Una nuez?
Пей меньше бальзама. Мне и так есть куда ходить.|Go easy on the balsam. I've got plenty of other visits.|Bebe menos bálsamo. Ya tengo bastantes visitas.
Привал|Base Camp|Campamento
Утро|Morning|Mañana
Пещера|Cave|Cueva
Погреб|Cellar|Bodega
Санаторий|Sanatorium|Sanatorio
Похмелье|Hangover|Resaca
Регламент|Regulations|Reglamento
Минимал|Minimal|Minimal
Наушники|Earmuffs|Orejeras
Орешки|Nuts|Nueces
Вечеринка|Party|Fiesta
Музыка|Music|Música
Валерий|Valery|Valerio
Нетопырь|Batface|Murciélago
Концерт по заявкам: все боссы подряд|Request concert: every boss in a row|Concierto a la carta: todos los jefes seguidos
Направо все свои. На карту: [Esc] или усилитель в конце|Friends to the right. To the map: [Esc] or the amp at the far end|Amigos a la derecha. Al mapa: [Esc] o el ampli del final
Гора подросла! Старые ленивцы с тобой|The mountain has grown! You kept your old sloths|¡La montaña ha crecido! Conservas tus perezosos
Сначала пройди этот участок!|Beat this stage first!|¡Primero supera este tramo!
Лавка, друзья и музыка|Shop, friends and music|Tienda, amigos y música
Теперь свой. Можно сыграть ещё раз|A friend now. Feel free to jam again|Ya es amigo. Puedes tocar otra vez
Босс. Просто так не пропустит|Boss. Won't let you pass that easily|Jefe. No te dejará pasar sin más
Ленивцы |Sloths |Perezosos 
  Шашлык съеден|  Kebab eaten|  Brocheta comida
  Шашлык где-то спрятан|  A kebab is hidden here|  Hay una brocheta oculta
ENTER войти|ENTER to go in|ENTER entrar
Продолжить|Continue|Continuar
Начать заново|New game|Empezar de cero
В горы!|To the mountains!|¡A la montaña!
Точно стереть?|Erase it all?|¿Borrar todo?
НИКИТА|NIKITA|NIKITA
ТИШЕ, ГОРЫ!|HUSH, MOUNTAINS!|¡SILENCIO, MONTAÑAS!
Джем у костра|Campfire Jam|Jam en la hoguera
Ленивцепад|Slothfall|Lluvia de perezosos
Козлиный рок|Goat Rock|Rock caprino
Рок-гараж|Rock Garage|Garaje rock
РОК-ГАРАЖ|ROCK GARAGE|GARAJE ROCK
Полегче|Easy|Fácil
Нормально|Normal|Normal
Все ноты|Every note|Todas las notas
Ода к радости|Ode to Joy|Himno a la alegría
Бетховен, панк-версия|Beethoven, punk version|Beethoven, versión punk
Мелодию знает каждый. Бетховен глухой, так что жаловаться не будет.|Everyone knows the tune. Beethoven is deaf, so he won't complain.|Todos conocen la melodía. Beethoven es sordo, así que no se quejará.
Туман над стеной|Fog over the Wall|Niebla sobre el muro
в духе Pink Floyd|in the spirit of Pink Floyd|al estilo de Pink Floyd
Медленно и печально. Козёл смотрит вдаль и всё понимает.|Slow and sad. The goat gazes into the distance and gets it.|Lento y triste. La cabra mira a lo lejos y lo entiende todo.
Лестница на Эльбрус|Stairway to Elbrus|Escalera al Elbrús
в духе Led Zeppelin|in the spirit of Led Zeppelin|al estilo de Led Zeppelin
Начинается тихо, а потом кто-то включает усилитель.|Starts quietly, then somebody turns on the amp.|Empieza suave y luego alguien enciende el ampli.
Дым над мангалом|Smoke on the Grill|Humo sobre la parrilla
в духе Deep Purple|in the spirit of Deep Purple|al estilo de Deep Purple
Орган, гитара и шашлык. Соседи уже знают слова.|Organ, guitar and kebab. The neighbors know the words by now.|Órgano, guitarra y brochetas. Los vecinos ya se saben la letra.
Двести двадцать|Two Hundred Twenty|Doscientos veinte
в духе AC/DC|in the spirit of AC/DC|al estilo de AC/DC
Три аккорда, шорты и розетка. Больше ничего не нужно.|Three chords, shorts and a socket. That's all you need.|Tres acordes, bermudas y un enchufe. No hace falta más.
В пещере горного короля|In the Hall of the Mountain King|En la gruta del rey de la montaña
Григ, метал-версия|Grieg, metal version|Grieg, versión metal
Написано про троллей, но ежи тоже довольны.|Written about trolls, but the hedgehogs like it too.|Escrita sobre troles, pero a los erizos también les gusta.
ESC назад|ESC back|ESC volver
Назад|Back|Volver
↑ ↓ песня   ← → сложность|↑ ↓ song   ← → difficulty|↑ ↓ canción   ← → dificultad
К песням|To the songs|A las canciones
Новый рекорд!|New record!|¡Nuevo récord!
Рекорд: |Best: |Récord: 
Качает!|It rocks!|¡Qué ritmo!
Соседи стучат в такт!|Neighbors bang in time!|¡Los vecinos golpean al compás!
СТАДИОН ТВОЙ!|THE STADIUM IS YOURS!|¡EL ESTADIO ES TUYO!
Бар «У Бориса»|Boris's Bar|El bar de Boris
Не буди Аркадьевну|Don't Wake Madame|No la despiertes
Покажу рифф, а ты повтори. Собьёшься, сделаем вид, что это джаз.|I show you a riff, you repeat it. If you slip, we'll call it jazz.|Te enseño un riff y lo repites. Si fallas, diremos que es jazz.
Слушай такт, потом повтори его стрелками|Listen to a bar, then repeat it with arrows|Escucha un compás y repítelo con flechas
Нажимай в том же ритме, что и друг|Press in the same rhythm as your friend|Pulsa con el mismo ritmo que tu amigo
Дальше стрелки прячутся: играй по памяти|Later the arrows hide: play from memory|Luego las flechas se esconden: toca de memoria
Проба пера|First Try|Primer intento
Козлиная рысь|Goat Trot|Trote de cabra
Ленивый блюз|Lazy Blues|Blues perezoso
Лесенка в палатку|Stairway to the Tent|Escalera a la tienda
Ежовый панк|Hedgehog Punk|Punk del erizo
Тихий час наоборот|Quiet Hours in Reverse|Silencio al revés
Два шага до рассола|Two Steps to Pickles|A dos pasos del caldo
Соседи, простите|Sorry, Neighbours|Perdón, vecinos
Приготовься...|Get ready...|Prepárate...
Повторяй!|Your turn!|¡Te toca!
Слушай!|Listen!|¡Escucha!
Чисто!|Perfect!|¡Perfecto!
Почти!|Almost!|¡Casi!
Это джаз!|That's jazz!|¡Es jazz!
Мы тут на ветке висели. Ветка кончилась. Лови!|We were hanging on a branch. The branch is over. Catch!|Colgábamos de una rama. Se acabó la rama. ¡Atrápanos!
← → бегай и лови ленивцев головой|← → run and catch sloths on your head|← → corre y atrapa perezosos con la cabeza
Относи башню в палатку или к костру: чем выше, тем больше очков|Take the tower to the tent or campfire: taller means more points|Lleva la torre a la tienda o a la hoguera: más alta, más puntos
Ёж рушит башню. Медиатор: +2|A hedgehog topples the tower. A pick: +2|El erizo derriba la torre. Púa: +2
Разбежались!|They ran away!|¡Se escaparon!
Полна голова!|Head is full!|¡Cabeza llena!
Живой звук? Ну-ну. Мелодия на тебе. Промажешь, будет тишина. Неловкая.|Live sound? Sure. The melody is on you. Miss it and there's silence. Awkward silence.|¿Sonido en vivo? Ya, ya. La melodía es tuya. Si fallas, silencio. Incómodo.
Жми Q S L P, когда нота дойдёт до линии|Press Q S L P when the note reaches the line|Pulsa Q S L P cuando la nota llegue a la línea
Жми стрелку, когда нота дойдёт до линии|Press the arrow when the note reaches the line|Pulsa la flecha cuando la nota llegue a la línea
Мелодию играешь ты: промах, и она молчит|You play the melody: miss and it goes silent|Tú tocas la melodía: si fallas, se calla
Серия без ошибок приводит в группу бас и клавиши|A clean streak brings in the bass and keys|Una racha limpia suma el bajo y los teclados
Бас вошёл!|Bass is in!|¡Entra el bajo!
Клавиши вошли!|Keys are in!|¡Entran los teclados!
ВСЯ ГРУППА!|FULL BAND!|¡TODA LA BANDA!
Ой...|Oops...|Uy...
Постой за стойкой минутку. Гости вежливые, пока не хотят пить.|Mind the bar for a minute. The guests are polite until they're thirsty.|Atiende la barra un minuto. Son educados hasta que tienen sed.
↑ ↓ выбрать стол, [X] пустить бутылку|↑ ↓ to pick a table, [X] to slide a bottle|↑ ↓ elegir mesa, [X] lanzar botella
Не подпускай гостей к стойке и не бросай впустую|Keep guests away from the bar and don't waste bottles|Que no lleguen a la barra, y no lances en vano
Пустые бутылки возвращаются: лови их у своего стола|Empty bottles come back: catch them at their table|Las botellas vacías vuelven: atrápalas en su mesa
Мимо!|Missed!|¡Fallo!
Дзынь!|Crash!|¡Crac!
Где сервис?!|Where's the service?!|¡¿Y el servicio?!
Тсс! Она только задремала. Палатка вон там. Ветки не трогай.|Shh! She just dozed off. The tent is over there. Mind the twigs.|¡Chist! Acaba de dormirse. La tienda está allí. Cuidado con las ramas.
Держи → и беги, пока гора храпит|Hold → and run while the mountain snores|Mantén → y corre mientras la montaña ronca
Прислушалась? Отпусти сразу: по снегу скользко|She's listening? Let go at once: snow is slippery|¿Escucha? Suelta ya: la nieve resbala
Через ветки прыгай: хруст её будит|Jump over twigs: the crunch wakes her|Salta las ramas: el crujido la despierta
ХРУСТЬ!|CRUNCH!|¡CRAC!
ЗАМРИ!|FREEZE!|¡QUIETO!
 сек| sec| s
Сыграть сначала|Start over|Empezar otra vez
Мини-уровень. Звёзды: |Mini-level. Stars: |Mininivel. Estrellas: 
Мини-уровень|Mini-level|Mininivel
ENTER играть|ENTER to play|ENTER jugar
Главное, что все живы!|At least everyone survived!|¡Al menos todos siguen vivos!
Для начала неплохо!|Not bad for a start!|¡Nada mal para empezar!
Публика просит ещё!|The crowd wants more!|¡El público pide más!
ЛЕГЕНДА!|LEGEND!|¡LEYENDA!
Результат: |Result: |Resultado: 
Сердце музыканта! Плюс одно сердце навсегда|Musician's Heart! One more heart, forever|¡Corazón de músico! Un corazón más para siempre
Все звёзды: |All stars: |Estrellas: 
Звёзд: |Stars: |Estrellas: 
. Сердце музыканта дадут за |. Musician's Heart at |. Corazón de músico con 
X ещё раз|X again|X otra vez
Нажми любую клавишу|Press any key|Pulsa cualquier tecla
Коснись экрана|Tap the screen|Toca la pantalla
Выбери пункт меню|Tap a menu item|Toca una opción
ENTER играть   ← → выбор   M звук   L язык|ENTER play   ← → select   M sound   L language|ENTER jugar   ← → elegir   M sonido   L idioma
18+  Трюки выполнял профессионал в шортах|18+  Stunts performed by a professional in shorts|18+  Acrobacias de un profesional en pantalón corto
Доброе утро, горы. Что-то... сквозит.|Good morning, mountains. Feels a bit... drafty.|Buenos días, montañas. Noto... corriente.
Стоп. А где ленивцы?! На шортах были ЛЕНИВЦЫ!|Wait. Where are the sloths?! My shorts had SLOTHS!|Espera. ¡¿Y los perezosos?! ¡Mis pantalones tenían PEREZOSOS!
«Мы на вершине. Тусим. Тебя не будили: ты храпел в ля миноре. Целуем, твои шорты»|"We're at the summit. Partying. Didn't wake you: you were snoring in A minor. XOXO, your shorts"|«Estamos en la cumbre. De fiesta. No te despertamos: roncabas en la menor. Besos, tus pantalones»
Без меня?! Гитара есть. Бальзам есть. Погнали!|Without me?! Got my guitar. Got my balsam. Let's go!|¡¿Sin mí?! Guitarra, sí. Bálsamo, sí. ¡Vamos!
пусто!|empty!|¡vacío!
Мы на|We're at|Estamos en
вершине|the top|la cumbre
ESC пропустить|ESC to skip|ESC saltar
Ленивцы на шортах|Sloths on shorts|Perezosos a bordo
Пришли в пляс|Got them dancing|Puestos a bailar
Лучшая серия в такт|Best beat streak|Mejor racha a compás
Секретный шашлык|Secret kebab|Brocheta secreta
не водится|none here|aquí no hay
съеден|eaten|comida
не найден|not found|sin hallar
Время|Time|Tiempo
Весь выводок в сборе!|The whole litter is back!|¡Toda la camada reunida!
Кто-то ещё висит на ветке...|Someone's still on a branch...|Alguno sigue en su rama...
ENTER дальше|ENTER to continue|ENTER seguir
Легенда двора и гор|Legend of yards and mountains|Leyenda del barrio y del monte
Народный артист перевала|People's Artist of the Pass|Artista del pueblo y del puerto
Душа палаточного лагеря|Soul of the campsite|Alma del campamento
Пришёл в пустых шортах, но весёлый|Came in empty shorts, but happy|Vino con pantalones vacíos, pero feliz
ТИХИЙ ЧАС ОТМЕНЁН!|QUIET HOURS CANCELLED!|¡SE ACABÓ EL SILENCIO!
Ленивцев вернулось: |Sloths returned: |Perezosos de vuelta: 
гостей|guests|invitados
гостя|guests|invitados
гость|guest|invitado
 на вечеринке. Похмелий: | at the party. Hangovers: | en la fiesta. Resacas: 
. Минут в пути: |. Minutes: |. Minutos: 
X играть с Аркадьевной дуэтом. ENTER в меню|X to duet with the mountain. ENTER menu|X para tocar a dúo con la montaña. ENTER menú
`.split('\n')) { if (!row.trim()) continue; const [ru, en, es] = row.split('|'); TR[ru] = { en, es }; }
const TR_KEYS = Object.keys(TR).sort((a, b) => b.length - a.length), CYR = /[а-яё]/i;
// Целая фраза либо, для составных строк, самые длинные знакомые куски
function tr(s) {
  s = String(s); if (lang === 'ru' || !CYR.test(s)) return s; if (TR[s]) return TR[s][lang]; const id = lang + s; if (trMemo[id]) return trMemo[id];
  let r = s; for (const k of TR_KEYS) if (r.includes(k)) { r = r.split(k).join(TR[k][lang]); if (!CYR.test(r)) break; } return trMemo[id] = r;
}
function setLang(l) { lang = l; document.documentElement.lang = l; try { localStorage.setItem('nikita-lang', l); } catch (e) { /* не страшно */ } }
const nextLang = () => setLang(LANGS[(LANGS.indexOf(lang) + 1) % 3]);
document.documentElement.lang = lang;
