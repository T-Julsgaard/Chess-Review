// Extension interface copy. Columns are English source, Brazilian Portuguese,
// Spanish, and Russian. Numbered placeholders carry game data through unchanged.
const rows = String.raw`
# Toolbar popup and site buttons
Chess Review — click to analyze this game|Chess Review — clique para analisar a partida|Chess Review — haz clic para analizar la partida|Chess Review — нажмите для анализа партии
Chess Review actions|Ações do Chess Review|Acciones de Chess Review|Действия Chess Review
Analyze this game|Analisar esta partida|Analizar esta partida|Анализировать партию
Active Chess.com or Lichess game|Partida aberta no Chess.com ou Lichess|Partida abierta en Chess.com o Lichess|Открытая партия на Chess.com или Lichess
Open Chess Review|Abrir Chess Review|Abrir Chess Review|Открыть Chess Review
Start without a game|Começar sem partida|Empezar sin partida|Начать без партии
Manual setup|Importação manual|Importación manual|Ручной импорт
URL or PGN|URL ou PGN|URL o PGN|URL или PGN
Chess.com / Lichess URL or PGN|URL do Chess.com ou Lichess, ou PGN|URL de Chess.com o Lichess, o PGN|URL Chess.com или Lichess либо PGN
https://lichess.org/CZmytj0X\nor paste a PGN: 1. e4 e5 2. Nf3 …|https://lichess.org/CZmytj0X\nou cole um PGN: 1. e4 e5 2. Nf3 …|https://lichess.org/CZmytj0X\no pega un PGN: 1. e4 e5 2. Nf3 …|https://lichess.org/CZmytj0X\nили вставьте PGN: 1. e4 e5 2. Nf3 …
Analyze pasted game|Analisar partida colada|Analizar partida pegada|Анализировать вставленную партию
Cancel import|Cancelar importação|Cancelar importación|Отменить импорт
Preview actions are disabled.|As ações estão desativadas na prévia.|Las acciones están desactivadas en la vista previa.|В режиме предпросмотра действия отключены.
Sample popup — actions are disabled.|Exemplo de menu. Ações desativadas.|Menú de ejemplo. Acciones desactivadas.|Пример меню. Действия отключены.
Fetching game …|Buscando partida…|Buscando partida…|Получение партии…
Opening analysis …|Abrindo análise…|Abriendo análisis…|Открытие анализа…
Loading the game page …|Carregando página da partida…|Cargando la página de la partida…|Загрузка страницы партии…
Opening Chess Review …|Abrindo Chess Review…|Abriendo Chess Review…|Открытие Chess Review…
Ready to review the game in your active tab.|Tudo pronto para revisar a partida da aba ativa.|Ya puedes revisar la partida de la pestaña activa.|Можно разобрать партию из активной вкладки.
For game review, open a Chess.com or Lichess game, or paste a URL or PGN below.|Abra uma partida do Chess.com ou Lichess, ou cole um URL ou PGN abaixo.|Abre una partida de Chess.com o Lichess, o pega un URL o PGN abajo.|Откройте партию на Chess.com или Lichess либо вставьте ссылку или PGN ниже.
Import canceled. You can retry or paste another game.|Importação cancelada. Tente novamente ou cole outra partida.|Importación cancelada. Vuelve a intentarlo o pega otra partida.|Импорт отменён. Повторите попытку или вставьте другую партию.
Paste a URL or PGN.|Cole um URL ou PGN.|Pega un URL o PGN.|Вставьте URL или PGN.
Couldn't read a game ID from that Lichess URL.|Não foi possível ler o ID da partida no URL do Lichess.|No se pudo leer el ID de la partida en el URL de Lichess.|Не удалось прочитать ID партии из ссылки Lichess.
Couldn't read a game ID from the URL.|Não foi possível ler o ID da partida no URL.|No se pudo leer el ID de la partida en el URL.|Не удалось прочитать ID партии из ссылки.
Fetching game from Lichess …|Buscando partida no Lichess…|Buscando la partida en Lichess…|Получение партии с Lichess…
Searching game archives …|Buscando nos arquivos de partidas…|Buscando en los archivos de partidas…|Поиск в архивах партий…
No active tab|Nenhuma aba ativa|No hay pestaña activa|Нет активной вкладки
Not a supported chess site|Site de xadrez incompatível|Sitio de ajedrez incompatible|Шахматный сайт не поддерживается
Could not find the active tab.|Não foi possível localizar a aba ativa.|No se pudo encontrar la pestaña activa.|Не удалось найти активную вкладку.
Unsupported game page|Página de partida incompatível|Página de partida incompatible|Страница партии не поддерживается
reload timed out|a página demorou demais para recarregar|se agotó el tiempo de recarga|истекло время перезагрузки
No open chess.com game page found.\nPaste a URL/PGN instead.|Nenhuma partida do Chess.com aberta.\nCole um URL ou PGN.|No se encontró una partida abierta de Chess.com.\nPega un URL o PGN.|Открытая партия Chess.com не найдена.\nВставьте URL или PGN.
Couldn't read the players on this page. Open the finished game on Chess.com and try again, or paste its PGN.|Não foi possível identificar os jogadores. Abra a partida concluída no Chess.com e tente novamente ou cole o PGN.|No se pudo identificar a los jugadores. Abre la partida terminada en Chess.com y vuelve a intentarlo, o pega su PGN.|Не удалось определить игроков. Откройте завершённую партию на Chess.com и повторите попытку или вставьте PGN.
Some game archives could not be loaded. Retry or paste the PGN.|Não foi possível carregar alguns arquivos. Tente novamente ou cole o PGN.|No se pudieron cargar algunos archivos. Vuelve a intentarlo o pega el PGN.|Не удалось загрузить часть архивов. Повторите попытку или вставьте PGN.
Couldn't find this game in either player's public archive (a game that just finished can take a few seconds to appear). Try again, or paste the PGN.|A partida não apareceu no arquivo público de nenhum jogador. Se acabou agora, aguarde alguns segundos ou cole o PGN.|La partida no figura en el archivo público de ningún jugador. Si acaba de terminar, espera unos segundos o pega el PGN.|Партия не найдена в открытых архивах игроков. Недавно завершённая партия может появиться через несколько секунд. Повторите попытку или вставьте PGN.
Chess.com doesn't publish Variants games in its public game archive. Copy the game's PGN on Chess.com and paste it instead.|O Chess.com não publica partidas de variantes no arquivo público. Copie o PGN no Chess.com e cole aqui.|Chess.com no publica las partidas de variantes en su archivo público. Copia el PGN desde Chess.com y pégalo aquí.|Chess.com не публикует партии в вариантах в открытом архиве. Скопируйте PGN партии на Chess.com и вставьте сюда.
Open this game on Chess.com and choose Analyze this game, or paste its PGN.|Abra no Chess.com e escolha Analisar esta partida ou cole o PGN.|Abre la partida en Chess.com y elige Analizar esta partida, o pega el PGN.|Откройте партию на Chess.com и выберите «Анализировать партию» или вставьте PGN.
Analyze with Chess Review|Analisar no Chess Review|Analizar con Chess Review|Анализ в Chess Review
Opening review…|Abrindo revisão…|Abriendo revisión…|Открытие разбора…
Couldn't open review — retry|Falha ao abrir. Tente de novo|No se pudo abrir. Reintentar|Не удалось открыть. Повторите
Reload the page ↻|Recarregue a página ↻|Recarga la página ↻|Обновите страницу ↻
Open your full game review|Abra a revisão completa|Abre la revisión completa|Открыть полный разбор
Accuracy preview unavailable|Prévia de precisão indisponível|Vista previa de precisión no disponible|Предпросмотр точности недоступен
Estimating your game’s accuracy…|Estimando a precisão…|Estimando la precisión…|Оценка точности игры…
{0} · No scored decisions|{0} · Sem decisões avaliadas|{0} · Sin decisiones evaluadas|{0} · Нет оценённых решений
{0} played with {1} accuracy|{0} · Precisão de {1}|{0} · Precisión del {1}|{0} · Точность {1}
Estimated locally at depth 8. The full review may give a different score.|Estimativa local na profundidade 8. A revisão completa pode dar outra nota.|Estimación local a profundidad 8. La revisión completa puede dar otra puntuación.|Локальная оценка на глубине 8. В полном разборе результат может отличаться.
From your saved full review.|Da revisão completa salva.|De la revisión completa guardada.|Из сохранённого полного разбора.
The extension didn't confirm opening the review. Reload the page and try again.|A abertura da revisão não foi confirmada. Recarregue a página e tente novamente.|No se confirmó la apertura de la revisión. Recarga la página y vuelve a intentarlo.|Расширение не подтвердило открытие разбора. Обновите страницу и повторите попытку.

# Workspace header, navigation and shared controls
Loading chessboard|Carregando tabuleiro|Cargando el tablero|Загрузка доски
Flip board|Virar tabuleiro|Girar tablero|Перевернуть доску
Share game (copy link)|Compartilhar partida (copiar link)|Compartir partida (copiar enlace)|Поделиться партией (скопировать ссылку)
Credits & attributions|Créditos e atribuições|Créditos y atribuciones|Авторы и источники
Settings|Configurações|Ajustes|Настройки
Sections|Seções|Secciones|Разделы
Review|Revisão|Revisión|Разбор
Learn|Aprender|Aprender|Обучение
Playstyle|Estilo|Estilo|Стиль
Feedback|Opinião|Opinión|Отзыв
Give feedback on the Chrome Web Store (opens in a new tab)|Deixe uma avaliação na Chrome Web Store (abre em outra aba)|Deja una reseña en Chrome Web Store (se abre en otra pestaña)|Оставить отзыв в интернет-магазине Chrome (новая вкладка)
Share link copied|Link copiado|Enlace copiado|Ссылка скопирована
Couldn't copy the link|Não foi possível copiar o link|No se pudo copiar el enlace|Не удалось скопировать ссылку
Could not copy the link|Não foi possível copiar o link|No se pudo copiar el enlace|Не удалось скопировать ссылку
Couldn't create link|Não foi possível criar o link|No se pudo crear el enlace|Не удалось создать ссылку
Credits and attributions|Créditos e atribuições|Créditos y atribuciones|Авторы и источники
Close credits|Fechar créditos|Cerrar créditos|Закрыть сведения об авторах
Contributors & Maintainers|Colaboradores e mantenedores|Colaboradores y mantenedores|Участники и сопровождающие
Contributor|Colaborador|Colaborador|Участник
Creator & lead developer|Criador e desenvolvedor principal|Creador y desarrollador principal|Автор и ведущий разработчик
Neural networks (NNUE)|Redes neurais (NNUE)|Redes neuronales (NNUE)|Нейронные сети (NNUE)
Source code on GitHub|Código-fonte no GitHub|Código fuente en GitHub|Исходный код на GitHub
Free & open source (GPLv3)|Gratuito e de código aberto (GPLv3)|Gratis y de código abierto (GPLv3)|Бесплатно, с открытым кодом (GPLv3)
Full license (GPLv3)|Licença completa (GPLv3)|Licencia completa (GPLv3)|Полный текст лицензии (GPLv3)
All attributions|Todas as atribuições|Todas las atribuciones|Все источники
All trademarks belong to their respective owners.|Todas as marcas pertencem aos respectivos titulares.|Todas las marcas pertenecen a sus respectivos titulares.|Все товарные знаки принадлежат их владельцам.
Cancel|Cancelar|Cancelar|Отмена
Close|Fechar|Cerrar|Закрыть
Clear|Limpar|Borrar|Очистить
Done|Concluir|Listo|Готово
Reset|Redefinir|Restablecer|Сбросить
Try again|Tentar novamente|Reintentar|Повторить
Open|Abrir|Abrir|Открыть
Next|Próximo|Siguiente|Далее
Previous|Anterior|Anterior|Назад
Start|Início|Inicio|Начало
End|Fim|Fin|Конец
Continue|Continuar|Continuar|Продолжить
Stop|Parar|Detener|Остановить
Play|Jogar|Jugar|Играть
Pause|Pausar|Pausar|Пауза
Hint|Dica|Pista|Подсказка
Skip|Pular|Saltar|Пропустить
Exit|Sair|Salir|Выйти
All|Todos|Todo|Все
Other|Outro|Otro|Другое
White|Brancas|Blancas|Белые
Black|Pretas|Negras|Чёрные
White to move|Brancas jogam|Juegan blancas|Ход белых
Black to move|Pretas jogam|Juegan negras|Ход чёрных
You|Você|Tú|Вы
Opponent|Adversário|Rival|Соперник
White has mate in {0}|As brancas dão mate em {0}|Las blancas dan mate en {0}|Мат в {0} за белых
Black has mate in {0}|As pretas dão mate em {0}|Las negras dan mate en {0}|Мат в {0} за чёрных
{0} to move. Chessboard.|Vez de {0}. Tabuleiro de xadrez.|Turno de {0}. Tablero de ajedrez.|Ход: {0}. Шахматная доска.
White to move. Chessboard.|Vez das brancas. Tabuleiro de xadrez.|Juegan blancas. Tablero de ajedrez.|Ход белых. Шахматная доска.
Black to move. Chessboard.|Vez das pretas. Tabuleiro de xadrez.|Juegan negras. Tablero de ajedrez.|Ход чёрных. Шахматная доска.
Chessboard|Tabuleiro de xadrez|Tablero de ajedrez|Шахматная доска
Queen|Dama|Dama|Ферзь
Rook|Torre|Torre|Ладья
Bishop|Bispo|Alfil|Слон
Knight|Cavalo|Caballo|Конь
Pawn|Peão|Peón|Пешка
King|Rei|Rey|Король
Choose promotion piece|Escolha a peça da promoção|Elige la pieza de promoción|Выберите фигуру для превращения
Promote to {0}|Promover a {0}|Promocionar a {0}|Превратить в {0}
Checkmate|Xeque-mate|Jaque mate|Мат
Moves|Lances|Jugadas|Ходы
Previous move|Lance anterior|Jugada anterior|Предыдущий ход
Next move|Próximo lance|Siguiente jugada|Следующий ход
First move|Primeiro lance|Primera jugada|Первый ход
Last move|Último lance|Última jugada|Последний ход
Show the move|Mostrar o lance|Mostrar la jugada|Показать ход
Highlight the piece to move|Destacar a peça a mover|Resaltar la pieza que debe moverse|Подсветить фигуру для хода
Close game|Fechar partida|Cerrar partida|Закрыть партию
Exit practice (Esc)|Sair do treino (Esc)|Salir de la práctica (Esc)|Выйти из тренировки (Esc)
Exit analysis (Esc)|Sair da análise (Esc)|Salir del análisis (Esc)|Выйти из анализа (Esc)
Variation start|Início da variante|Inicio de la variante|Начало варианта
Variation end|Fim da variante|Fin de la variante|Конец варианта
Starting position|Posição inicial|Posición inicial|Начальная позиция
Final position.|Posição final.|Posición final.|Конечная позиция.
Error: {0}|Erro: {0}|Error: {0}|Ошибка: {0}
Required analysis data could not be loaded. Please retry analysis.|Não foi possível carregar os dados da análise. Tente novamente.|No se pudieron cargar los datos del análisis. Vuelve a intentarlo.|Не удалось загрузить данные анализа. Повторите попытку.

# Game search, library and import
Chess site|Site de xadrez|Sitio de ajedrez|Шахматный сайт
Find games|Buscar partidas|Buscar partidas|Найти партии
Find a game|Busque uma partida|Busca una partida|Поиск партии
Username|Nome de usuário|Usuario|Имя пользователя
Enter a username to find games.|Digite um nome de usuário para buscar partidas.|Escribe un nombre de usuario para buscar partidas.|Введите имя пользователя для поиска партий.
Use 2–30 letters, numbers, underscores or hyphens.|Use de 2 a 30 letras, números, sublinhados ou hífens.|Usa de 2 a 30 letras, números, guiones bajos o guiones.|Введите от 2 до 30 букв, цифр, подчёркиваний или дефисов.
Previous month|Mês anterior|Mes anterior|Предыдущий месяц
Next month|Próximo mês|Mes siguiente|Следующий месяц
Calendar month in UTC|Mês do calendário em UTC|Mes del calendario en UTC|Календарный месяц по UTC
Date unknown|Data desconhecida|Fecha desconocida|Дата неизвестна
Loading games…|Carregando partidas…|Cargando partidas…|Загрузка партий…
No games this month. Try another month or search for another player.|Nenhuma partida neste mês. Tente outro mês ou busque outro jogador.|No hay partidas este mes. Prueba otro mes o busca otro jugador.|В этом месяце партий нет. Выберите другой месяц или найдите другого игрока.
This game could not be opened. Choose another game or try again.|Não foi possível abrir esta partida. Escolha outra ou tente novamente.|No se pudo abrir esta partida. Elige otra o vuelve a intentarlo.|Не удалось открыть партию. Выберите другую или повторите попытку.
Too many requests. Give it a moment and try again.|Muitas solicitações. Aguarde um momento e tente novamente.|Demasiadas solicitudes. Espera un momento y vuelve a intentarlo.|Слишком много запросов. Подождите немного и повторите попытку.
Couldn’t load these games. Check your connection and try again.|Não foi possível carregar as partidas. Confira a conexão e tente novamente.|No se pudieron cargar las partidas. Comprueba tu conexión y vuelve a intentarlo.|Не удалось загрузить партии. Проверьте подключение и повторите попытку.
Couldn’t load games. Check your connection and try again.|Não foi possível carregar as partidas. Confira a conexão e tente novamente.|No se pudieron cargar las partidas. Comprueba tu conexión y vuelve a intentarlo.|Не удалось загрузить партии. Проверьте подключение и повторите попытку.
Win|Vitória|Victoria|Победа
Loss|Derrota|Derrota|Поражение
Draw|Empate|Tablas|Ничья
Wins|Vitórias|Victorias|Победы
Losses|Derrotas|Derrotas|Поражения
Draws|Empates|Tablas|Ничьи
as White|de brancas|con blancas|за белых
as Black|de pretas|con negras|за чёрных
As White|De brancas|Con blancas|За белых
As Black|De pretas|Con negras|За чёрных
{0} · as White|{0} · de brancas|{0} · con blancas|{0} · за белых
{0} · as Black|{0} · de pretas|{0} · con negras|{0} · за чёрных
Library|Biblioteca|Biblioteca|Архив
Saved games|Partidas salvas|Partidas guardadas|Сохранённые партии
Your games|Suas partidas|Tus partidas|Ваши партии
Remove favorite|Remover dos favoritos|Quitar de favoritos|Убрать из избранного
Favorite|Favoritar|Añadir a favoritos|В избранное
Favorites|Favoritas|Favoritas|Избранное
Open game against {0}|Abrir partida contra {0}|Abrir partida contra {0}|Открыть партию против {0}
Open game against unknown player|Abrir partida contra jogador desconhecido|Abrir partida contra un jugador desconocido|Открыть партию с неизвестным соперником
vs {0}|contra {0}|contra {0}|против {0}
Sort|Ordenar|Ordenar|Сортировка
Most recent|Mais recentes|Más recientes|Недавние
Highest accuracy|Maior precisão|Mayor precisión|По точности
Highest rating|Maior rating|Mayor puntuación|По рейтингу
Result|Resultado|Resultado|Результат
All results|Todos os resultados|Todos los resultados|Все результаты
Type|Tipo|Tipo|Тип
All types|Todos os tipos|Todos los tipos|Все типы
No games match these filters.|Nenhuma partida corresponde aos filtros.|Ninguna partida coincide con los filtros.|Нет партий по этим фильтрам.
Analyzed games are saved here automatically. Analyze a game to start your library.|As partidas analisadas são salvas aqui. Analise uma partida para começar sua biblioteca.|Las partidas analizadas se guardan aquí. Analiza una partida para empezar tu biblioteca.|Разобранные партии сохраняются здесь. Проанализируйте партию, чтобы пополнить архив.
1 review has not been saved.|1 revisão não foi salva.|1 revisión sin guardar.|Не сохранён 1 разбор.
{0} reviews have not been saved.|Revisões não salvas: {0}.|Revisiones sin guardar: {0}.|Несохранённых разборов: {0}.
Saving…|Salvando…|Guardando…|Сохранение…
Retry saving|Tentar salvar novamente|Volver a guardar|Повторить сохранение
Bullet|Bullet|Bala|Пуля
Blitz|Blitz|Relámpago|Блиц
Rapid|Rápido|Rápida|Рапид
Classical|Clássico|Clásica|Классика
Daily|Diário|Diaria|Заочные
Games|Partidas|Partidas|Партии
Import games|Importar partidas|Importar partidas|Импорт партий
Last {0} games|Últimas {0} partidas|Últimas {0} partidas|Последние {0} партий
Past 7 days|Últimos 7 dias|Últimos 7 días|Последние 7 дней
Past 30 days|Últimos 30 dias|Últimos 30 días|Последние 30 дней
Past 3 months|Últimos 3 meses|Últimos 3 meses|Последние 3 месяца
This year|Este ano|Este año|Этот год
Fast|Rápido|Rápido|Быстро
Recommended|Recomendado|Recomendado|Рекомендуется
Deep|Profundo|Profundo|Глубоко
Depth|Profundidade|Profundidad|Глубина
The engine depth in Settings. Imported reviews use it, so they open later without analyzing again.|A profundidade do motor em Configurações. As revisões importadas a usam e abrem depois sem nova análise.|Profundidad del motor en Ajustes. Se usa al importar para que las revisiones se abran luego sin repetir el análisis.|Глубина движка из настроек. Импортированные разборы используют её и впоследствии открываются без повторного анализа.
Time on this device|Tempo neste dispositivo|Tiempo en este dispositivo|Время на этом устройстве
under a minute|menos de um minuto|menos de un minuto|меньше минуты
Import progress|Progresso da importação|Progreso de importación|Ход импорта
No new games in this range|Nenhuma partida nova no período|No hay partidas nuevas en este periodo|Нет новых партий за этот период
The library is full of favorites|A biblioteca está cheia de favoritas|La biblioteca está llena de favoritas|Архив заполнен избранными партиями
The newest {0} games: the library keeps {1}|As {0} mais recentes. Limite da biblioteca: {1}|Las {0} más recientes. Límite de la biblioteca: {1}|Самые свежие партии: {0}. Лимит архива: {1}
Counting games…|Contando partidas…|Contando partidas…|Подсчёт партий…
Couldn’t count the games|Falha ao contar partidas|No se pudieron contar las partidas|Не удалось подсчитать партии
{0} games of typical length|{0} partidas de duração típica|{0} partidas de duración normal|Партий обычной длины: {0}
Enter a username to count the games|Digite um usuário para contar as partidas|Escribe un usuario para contar las partidas|Введите имя игрока для подсчёта партий
Up to date|Em dia|Al día|Уже актуально
From earlier reviews on this computer.|Com base em revisões anteriores neste computador.|A partir de revisiones anteriores en este equipo.|По предыдущим разборам на этом компьютере.
From earlier reviews on this computer at another depth.|Com base em revisões anteriores com outra profundidade.|A partir de revisiones anteriores a otra profundidad.|По предыдущим разборам на этом компьютере с другой глубиной.
A first guess for this computer. It sharpens once games have been analyzed.|Estimativa inicial para este computador. Melhora após analisar partidas.|Estimación inicial para este equipo. Mejorará al analizar partidas.|Предварительная оценка для этого компьютера. Она уточнится после анализа партий.
Unstar some games to make room for new ones.|Remova algumas partidas dos favoritos para abrir espaço.|Quita algunas partidas de favoritos para hacer sitio.|Уберите некоторые партии из избранного, чтобы освободить место.
Your library keeps {0} games, so this removes the {1} saved longest ago. Favorites stay.|A biblioteca guarda {0} partidas. As {1} mais antigas serão removidas. As favoritas ficam.|La biblioteca guarda {0} partidas. Se eliminarán las {1} más antiguas. Las favoritas se conservan.|Архив вмещает {0} партий. Старые партии будут удалены: {1}. Избранные сохранятся.
Import {0} game|Importar {0} partida|Importar {0} partida|Импортировать {0} партию
Import {0} games|Importar {0} partidas|Importar {0} partidas|Импортировать партии ({0})
Importing games…|Importando partidas…|Importando partidas…|Импорт партий…
Finding games…|Buscando partidas…|Buscando partidas…|Поиск партий…
Stopping…|Parando…|Deteniendo…|Остановка…
Enter a username to import games.|Digite um usuário para importar partidas.|Escribe un usuario para importar partidas.|Введите имя игрока для импорта партий.
No new games to import.|Não há novas partidas para importar.|No hay partidas nuevas para importar.|Нет новых партий для импорта.
Stopped: {0}|Interrompido: {0}|Detenido: {0}|Остановлено: {0}
Stopped because another game was opened.|Interrompido porque outra partida foi aberta.|Se detuvo porque se abrió otra partida.|Остановлено при открытии другой партии.
Stopped.|Interrompido.|Detenido.|Остановлено.
{0} could not be analyzed.|Não foi possível analisar {0}.|No se pudo analizar {0}.|Не удалось проанализировать: {0}.
All done.|Tudo pronto.|Todo listo.|Всё готово.
Library cleanup will be retried|A limpeza da biblioteca será retomada|Se reintentará la limpieza de la biblioteca|Очистка архива будет повторена

# Review, analysis and layout controls
Calculating|Calculando|Calculando|Расчёт
Calculating…|Calculando…|Calculando…|Расчёт…
Analysis data not found (open via the popup).|Dados da análise não encontrados. Abra pelo menu da extensão.|No se encontraron datos de análisis. Abre desde el menú de la extensión.|Данные анализа не найдены. Откройте партию через меню расширения.
No game loaded.|Nenhuma partida carregada.|No se ha cargado ninguna partida.|Партия не загружена.
Load a game|Carregue uma partida|Carga una partida|Загрузите партию
Load a game with moves to review. Standalone positions are not supported.|Carregue uma partida com lances. Posições isoladas não são compatíveis.|Carga una partida con jugadas. Las posiciones sueltas no son compatibles.|Загрузите партию с ходами. Отдельные позиции не поддерживаются.
Open a game to reorganize review panels.|Abra uma partida para reorganizar os painéis.|Abre una partida para reorganizar los paneles.|Откройте партию, чтобы переставить панели.
Reorganize panels|Reorganizar painéis|Reorganizar paneles|Переставить панели
Move layout toolbar|Mover barra de layout|Mover la barra de diseño|Переместить панель компоновки
Drag to move the toolbar, or use arrow keys. Select panels to move or scale them together.|Arraste a barra ou use as setas. Selecione painéis para mover ou redimensionar juntos.|Arrastra la barra o usa las flechas. Selecciona paneles para moverlos o escalarlos juntos.|Перетащите панель инструментов или используйте стрелки. Выберите панели для совместного перемещения или изменения размера.
Layout|Layout|Diseño|Раскладка
Grid|Grade|Cuadrícula|Сетка
Layout grid spacing|Espaçamento da grade|Espaciado de la cuadrícula|Шаг сетки
Right panels|Painéis da direita|Paneles de la derecha|Правые панели
Export|Exportar|Exportar|Экспорт
Drag to move|Arraste para mover|Arrastra para mover|Перетащите для перемещения
Drag to change width|Arraste para mudar a largura|Arrastra para cambiar el ancho|Перетащите для изменения ширины
Drag to change height|Arraste para mudar a altura|Arrastra para cambiar la altura|Перетащите для изменения высоты
Drag to resize|Arraste para redimensionar|Arrastra para cambiar el tamaño|Перетащите для изменения размера
Drag to move selected panels|Arraste para mover os painéis selecionados|Arrastra para mover los paneles seleccionados|Перетащите выбранные панели
Drag to scale selected panels|Arraste para redimensionar os painéis selecionados|Arrastra para escalar los paneles seleccionados|Перетащите для изменения размера выбранных панелей
Expand layout toolbar|Expandir barra de layout|Expandir la barra de diseño|Развернуть панель компоновки
Minimize layout toolbar|Recolher barra de layout|Minimizar la barra de diseño|Свернуть панель компоновки
That file isn't a Chess Review panel layout.|O arquivo não é um layout do Chess Review.|El archivo no es un diseño de Chess Review.|Файл не содержит раскладку Chess Review.
Panel layout imported.|Layout importado.|Diseño importado.|Раскладка импортирована.
That file is too large to be a panel layout.|O arquivo é grande demais para um layout.|El archivo es demasiado grande para ser un diseño.|Файл слишком велик для раскладки.
{0} panel selected|{0} painel selecionado|{0} panel seleccionado|Выбрана {0} панель
{0} panels selected|Painéis selecionados: {0}|Paneles seleccionados: {0}|Выбрано панелей: {0}
Evaluation|Avaliação|Evaluación|Оценка
Eval|Aval.|Eval.|Оц.
Eval …|Aval. …|Eval. …|Оц. …
Position evaluation: calculating…|Avaliação da posição: calculando…|Evaluación de la posición: calculando…|Оценка позиции: расчёт…
Equal position|Posição igualada|Posición igualada|Равная позиция
Equal position.|Posição igualada.|Posición igualada.|Равная позиция.
White is ahead by {0} pawns|As brancas têm {0} peões de vantagem|Las blancas tienen {0} peones de ventaja|Перевес белых: {0} пеш.
Black is ahead by {0} pawns|As pretas têm {0} peões de vantagem|Las negras tienen {0} peones de ventaja|Перевес чёрных: {0} пеш.
Evaluation from White’s perspective: positive favors White; negative favors Black.|Avaliação do ponto de vista das brancas. Positivo favorece as brancas, negativo favorece as pretas.|Evaluación desde el punto de vista de las blancas. Los valores positivos favorecen a las blancas y los negativos a las negras.|Оценка с точки зрения белых. Плюс в пользу белых, минус в пользу чёрных.
Positive favors White; negative favors Black. M means mate.|Positivo favorece as brancas, negativo favorece as pretas. M indica mate.|Positivo a favor de blancas, negativo a favor de negras. M indica mate.|Плюс в пользу белых, минус в пользу чёрных. M означает мат.
Game evaluation. Use arrow keys to explore moves.|Avaliação da partida. Use as setas para navegar pelos lances.|Evaluación de la partida. Usa las flechas para recorrer las jugadas.|Оценка партии. Используйте стрелки для просмотра ходов.
Load a game to see its evaluation|Carregue uma partida para ver a avaliação|Carga una partida para ver su evaluación|Загрузите партию, чтобы увидеть оценку
Waiting for analysis…|Aguardando análise…|Esperando el análisis…|Ожидание анализа…
Analyzing|Analisando|Analizando|Анализ
Analysing|Analisando|Analizando|Анализ
Analyzing…|Analisando…|Analizando…|Анализ…
Analyzing …|Analisando…|Analizando…|Анализ…
Analyse|Analisar|Analizar|Анализировать
Analysis cancelled|Análise cancelada|Análisis cancelado|Анализ отменён
Helper analysis cancelled|Análise auxiliar cancelada|Análisis auxiliar cancelado|Вспомогательный анализ отменён
Analysis stopped before the game was complete.|A análise parou antes de concluir a partida.|El análisis se detuvo antes de completar la partida.|Анализ остановился до завершения партии.
Analysis stopped early: {0}|A análise parou antes do fim: {0}|El análisis se detuvo antes de tiempo: {0}|Анализ остановился досрочно: {0}
Retry analysis|Tentar analisar novamente|Reintentar el análisis|Повторить анализ
Engine unavailable — couldn't start Stockfish in this browser.|Não foi possível iniciar o Stockfish neste navegador.|No se pudo iniciar Stockfish en este navegador.|Не удалось запустить Stockfish в этом браузере.
No Stockfish build could be started.|Não foi possível iniciar nenhuma versão do Stockfish.|No se pudo iniciar ninguna versión de Stockfish.|Не удалось запустить ни одну версию Stockfish.
Stockfish stopped before this position was ready.|O Stockfish parou antes de analisar esta posição.|Stockfish se detuvo antes de analizar esta posición.|Stockfish остановился до расчёта этой позиции.
Engine|Motor|Motor|Движок
Engine explanations|Explicações do motor|Explicaciones del motor|Объяснения движка
Engine lines are hidden during practice|Linhas do motor ocultas durante o treino|Líneas del motor ocultas durante la práctica|Линии движка скрыты во время тренировки
Engine lines are hidden until you solve it.|As linhas do motor aparecem quando você resolver.|Las líneas del motor aparecerán cuando lo resuelvas.|Варианты движка появятся после решения.
Load a game to explore the best moves.|Carregue uma partida para explorar os melhores lances.|Carga una partida para explorar las mejores jugadas.|Загрузите партию, чтобы изучить лучшие ходы.
Add another engine line|Adicionar linha do motor|Añadir una línea del motor|Добавить вариант движка
Remove the last engine line|Remover última linha do motor|Quitar la última línea del motor|Убрать последний вариант
− Remove line|− Remover linha|− Quitar línea|− Убрать вариант
+ Add line|+ Adicionar linha|+ Añadir línea|+ Добавить вариант
Depth {0}|Profundidade {0}|Profundidad {0}|Глубина {0}
Play best moves from this position|Jogar os melhores lances desta posição|Jugar las mejores jugadas desde esta posición|Разыграть лучшие ходы из этой позиции
▶ Play best moves from here|▶ Jogar melhores lances|▶ Jugar mejores jugadas|▶ Разыграть лучшие ходы
Stop playing best moves|Parar os melhores lances|Dejar de jugar las mejores jugadas|Остановить показ лучших ходов
Finding another line…|Buscando outra linha…|Buscando otra línea…|Поиск другого варианта…
No other candidate|Nenhum outro candidato|Sin otras jugadas candidatas|Нет других ходов
Best line|Melhor linha|Mejor línea|Лучший вариант
Alternative {0}|Alternativa {0}|Alternativa {0}|Вариант {0}
Explore variation|Explorar variante|Explorar variante|Изучить вариант
Explore variation {0}|Explorar variante {0}|Explorar variante {0}|Изучить вариант {0}
Exploring a variation.|Explorando uma variante.|Explorando una variante.|Просмотр варианта.
Variation|Variante|Variante|Вариант
Opening unknown|Abertura desconhecida|Apertura desconocida|Неизвестный дебют
Unknown opening|Abertura desconhecida|Apertura desconocida|Неизвестный дебют
Coach|Treinador|Entrenador|Тренер
Use ← and → to step through the game.|Use ← e → para navegar pela partida.|Usa ← y → para recorrer la partida.|Используйте ← и → для просмотра партии.
{0} is a brilliant find.|{0} é um achado brilhante.|{0} es un hallazgo brillante.|{0} — блестящая находка.
{0} is a great move.|{0} é um ótimo lance.|{0} es una gran jugada.|{0} — отличный ход.
{0} is the best move.|{0} é o melhor lance.|{0} es la mejor jugada.|{0} — лучший ход.
{0} is excellent.|{0} é um excelente lance.|{0} es una jugada excelente.|{0} — превосходный ход.
{0} is a good move.|{0} é um bom lance.|{0} es una buena jugada.|{0} — хороший ход.
{0} is a book move.|{0} é um lance teórico.|{0} es una jugada de libro.|{0} — теоретический ход.
{0} is an inaccuracy.|{0} é uma imprecisão.|{0} es una imprecisión.|{0} — неточность.
{0} is a mistake.|{0} é um erro.|{0} es un error.|{0} — ошибка.
{0} misses a stronger chance.|{0} perde uma chance melhor.|{0} deja escapar una mejor oportunidad.|{0} упускает более сильное продолжение.
{0} is a blunder.|{0} é um erro grave.|{0} es un error grave.|{0} — грубая ошибка.
Show threat|Mostrar ameaça|Mostrar amenaza|Показать угрозу
Hide threat|Ocultar ameaça|Ocultar amenaza|Скрыть угрозу
Explore the reply →|Explorar a resposta →|Explorar la respuesta →|Изучить ответ →
Better:|Melhor:|Mejor:|Сильнее:
Practice|Treinar|Practicar|Тренировка
Practice your mistakes|Treinar seus erros|Practicar tus errores|Работа над ошибками
Find a stronger move|Encontre um lance mais forte|Encuentra una jugada más fuerte|Найдите более сильный ход
Getting your first mistake ready…|Preparando o primeiro erro…|Preparando el primer error…|Подготовка первой ошибки…
✓ Correct! Moving on…|✓ Correto! Próximo lance…|✓ ¡Correcto! Siguiente jugada…|✓ Верно! Дальше…
✓ Correct — last one. Well done!|✓ Correto, era o último. Muito bem!|✓ Correcto, era la última. ¡Bien hecho!|✓ Верно! Это последний ход. Отлично!
No hint available for this position.|Sem dica para esta posição.|No hay pista para esta posición.|Для этой позиции нет подсказки.
Accuracy|Precisão|Precisión|Точность
Game accuracy|Precisão da partida|Precisión de la partida|Точность партии
Move quality|Qualidade dos lances|Calidad de las jugadas|Качество ходов
Advanced|Avançado|Avanzado|Подробнее
Classified so far|Classificados até agora|Clasificadas hasta ahora|Уже оценено
Moves classified|Lances classificados|Jugadas clasificadas|Оценено ходов
{0} moves classified|Lances classificados: {0}|Jugadas clasificadas: {0}|Оценено ходов: {0}
{0} moves classified so far|Lances classificados até agora: {0}|Jugadas clasificadas hasta ahora: {0}|Уже оценено ходов: {0}
Show fewer categories|Mostrar menos categorias|Mostrar menos categorías|Показать меньше категорий
Show all categories|Mostrar todas as categorias|Mostrar todas las categorías|Показать все категории
Accuracy by game phase|Precisão por fase da partida|Precisión por fase de la partida|Точность по фазам партии
Accuracy by phase|Precisão por fase|Precisión por fase|Точность по фазам
Opening|Abertura|Apertura|Дебют
Middlegame|Meio-jogo|Medio juego|Миттельшпиль
Endgame|Final|Final|Эндшпиль
Not enough data|Dados insuficientes|Datos insuficientes|Недостаточно данных
Cycle through moves.|Percorrer lances.|Recorrer jugadas.|Перебирать ходы.
Star|Favoritar|Añadir a favoritos|В избранное
Unstar|Remover dos favoritos|Quitar de favoritos|Убрать из избранного
Starred|Favorito|Favorito|В избранном
No scored decisions|Sem decisões avaliadas|Sin decisiones evaluadas|Нет оценённых решений
No such decisions|Nenhuma decisão desse tipo|No hay decisiones de ese tipo|Нет таких решений
Decision quality|Qualidade das decisões|Calidad de las decisiones|Качество решений
Average centipawn loss|Perda média em centipeões|Pérdida media en centipeones|Средняя потеря в сантипешках
Engine top-move match|Coincidência com o motor|Coincidencia con el motor|Совпадение с движком
Largest evaluation loss|Maior perda na avaliação|Mayor pérdida de evaluación|Наибольшая потеря оценки
No scored loss|Sem perda avaliada|Sin pérdidas evaluadas|Нет оценённых потерь
Longest clean streak|Maior sequência sem erros|Mayor racha sin errores|Лучшая серия без ошибок
No clean decisions|Sem decisões sem erros|Sin decisiones acertadas|Нет решений без ошибок
Accuracy in balanced positions|Precisão em posições equilibradas|Precisión en posiciones igualadas|Точность в равных позициях
Accuracy while defending|Precisão na defesa|Precisión al defender|Точность в защите
Accuracy while ahead|Precisão em vantagem|Precisión con ventaja|Точность при перевесе
Punished opponent mistakes|Erros do adversário aproveitados|Errores del rival aprovechados|Использование ошибок соперника
Needs classified moves|Requer lances classificados|Requiere jugadas clasificadas|Нужны оценённые ходы
Bounce-back accuracy|Precisão após um erro|Precisión tras un error|Точность после ошибки
Only moves found|Únicos lances encontrados|Únicas jugadas encontradas|Найдены единственные ходы
critical decisions|decisões críticas|decisiones críticas|критические решения
Needs two analysis lines|Requer duas linhas de análise|Requiere dos líneas de análisis|Нужны два варианта анализа
On the clock|No relógio|En el reloj|Игра по времени
Clock advantage|Vantagem no relógio|Ventaja de tiempo|Перевес по времени
Average thinking time|Tempo médio por lance|Tiempo medio de reflexión|Среднее время на ход
Clock data needed|Requer dados do relógio|Se necesitan datos del reloj|Нужны данные часов
Longest think|Maior tempo para um lance|Mayor tiempo de reflexión|Самое долгое обдумывание
Accuracy in time trouble|Precisão com pouco tempo|Precisión en apuros de tiempo|Точность в цейтноте
Needs clocks and time control|Requer relógios e controle de tempo|Requiere relojes y control de tiempo|Нужны часы и контроль времени
Accuracy on snap moves|Precisão em lances rápidos|Precisión en jugadas rápidas|Точность быстрых ходов
Accuracy on long thinks|Precisão com mais reflexão|Precisión tras pensar más|Точность долгих ходов
Estimated rating|Rating estimado|Puntuación estimada|Расчётный рейтинг
Estimated Elo|Elo estimado|Elo estimado|Расчётный Эло
Unavailable|Indisponível|No disponible|Недоступно
Lower is better · 100 cp = 1 pawn|Quanto menor, melhor · 100 cp = 1 peão|Cuanto menor, mejor · 100 cp = 1 peón|Чем меньше, тем лучше · 100 сп = 1 пешка
Not scored|Não avaliado|Sin evaluar|Не оценено
not scored|não avaliado|sin evaluar|не оценено
{0} scored decisions|Decisões avaliadas: {0}|Decisiones evaluadas: {0}|Оценено решений: {0}
Load a game to see its accuracy.|Carregue uma partida para ver a precisão.|Carga una partida para ver su precisión.|Загрузите партию, чтобы увидеть точность.
Phase scores appear as analysis progresses.|As pontuações por fase aparecem durante a análise.|Las puntuaciones por fase aparecen conforme avanza el análisis.|Оценки по фазам появляются по мере анализа.
— Phase not reached or no scored decisions.|— Fase não alcançada ou sem decisões avaliadas.|— Fase no alcanzada o sin decisiones evaluadas.|— Фаза не достигнута или нет оценённых решений.
Stats appear when analysis finishes.|As estatísticas aparecem após a análise.|Las estadísticas aparecen al terminar el análisis.|Статистика появится после анализа.
Forced moves excluded. Centipawn stats omit mate scores.|Lances forçados são excluídos. Avaliações de mate não entram nas estatísticas de centipeões.|Se excluyen las jugadas forzadas. Los mates quedan fuera de las estadísticas en centipeones.|Вынужденные ходы исключены. Оценки мата не учитываются в статистике сантипешек.

# Welcome tour and Learn
Welcome to Chess Review|Boas-vindas ao Chess Review|Te damos la bienvenida a Chess Review|Добро пожаловать в Chess Review
Your player profile|Seu perfil de jogador|Tu perfil de jugador|Ваш игровой профиль
See how you really play: accuracy, openings, habits and endings from your recent games, all in one place.|Veja como você joga: precisão, aberturas, hábitos e finais das suas partidas recentes, tudo em um só lugar.|Descubre cómo juegas: precisión, aperturas, hábitos y finales de tus partidas recientes, todo en un mismo lugar.|Узнайте, как вы играете: точность, дебюты, привычки и концовки ваших недавних партий в одном месте.
Learn with Chess Review|Aprenda com o Chess Review|Aprende con Chess Review|Учитесь с Chess Review
Sharpen your game with 50,000 puzzles and opening lessons. Free, offline and ready whenever you are.|Aprimore seu jogo com 50 mil problemas e lições de abertura. Grátis, offline e sempre disponível.|Mejora tu juego con 50 000 problemas y lecciones de aperturas. Gratis, sin conexión y siempre a mano.|Улучшайте игру с 50 000 задач и уроками по дебютам. Бесплатно, без интернета, в любое время.
See why a move works, what went wrong and what to play instead. Engine explanations are now on. Use the switch in Insights to bring your coach back anytime.|Entenda por que um lance funciona, onde errou e o que poderia jogar. As explicações do motor estão ativadas. Você pode reativar o treinador no painel de análise.|Descubre por qué funciona una jugada, qué salió mal y qué jugar en su lugar. Las explicaciones del motor están activadas. Puedes volver al entrenador desde el panel de análisis.|Узнайте, почему ход работает, где произошла ошибка и что стоило сыграть. Объяснения движка включены. Тренера можно вернуть переключателем в панели разбора.
Got it|Entendi|Entendido|Понятно
Let the current practice move finish, then open the profile.|Aguarde o fim do lance de treino e abra o perfil.|Espera a que termine la jugada de práctica y abre el perfil.|Дождитесь завершения тренировочного хода и откройте профиль.
Let the current practice move finish, then open learning.|Aguarde o fim do lance de treino e abra a área de aprendizado.|Espera a que termine la jugada de práctica y abre el área de aprendizaje.|Дождитесь завершения тренировочного хода и откройте обучение.
The player profile could not load. Try again.|Não foi possível carregar o perfil. Tente novamente.|No se pudo cargar el perfil. Vuelve a intentarlo.|Не удалось загрузить профиль. Повторите попытку.
The player profile could not open.|Não foi possível abrir o perfil.|No se pudo abrir el perfil.|Не удалось открыть профиль.
Learning could not load. Try opening it again.|Não foi possível carregar a área de aprendizado. Tente abrir novamente.|No se pudo cargar el área de aprendizaje. Vuelve a abrirla.|Не удалось загрузить обучение. Попробуйте открыть его снова.
← Back to review|← Voltar à revisão|← Volver a la revisión|← К разбору
Learning could not load|Falha ao carregar o aprendizado|No se pudo cargar el aprendizaje|Не удалось загрузить обучение
Preparing your learning workspace…|Preparando a área de aprendizado…|Preparando el área de aprendizaje…|Подготовка обучения…
Loading your saved progress and offline library.|Carregando seu progresso salvo e a biblioteca offline.|Cargando tu progreso guardado y la biblioteca sin conexión.|Загрузка прогресса и офлайн-библиотеки.
Your progress could not be saved or loaded. Practice is still available.|Não foi possível salvar ou carregar seu progresso. Você ainda pode treinar.|No se pudo guardar o cargar tu progreso. Aún puedes practicar.|Не удалось сохранить или загрузить прогресс. Тренировки по-прежнему доступны.
Learning destinations|Seções de aprendizado|Secciones de aprendizaje|Разделы обучения
Puzzles|Problemas|Problemas|Задачи
Openings|Aberturas|Aperturas|Дебюты
Concepts|Conceitos|Conceptos|Основы
Continue your unfinished puzzle|Continuar o problema inacabado|Continuar el problema pendiente|Продолжить незавершённую задачу
Continue your concept lesson|Continuar sua lição de conceitos|Continuar la lección de conceptos|Продолжить урок по основам
Continue your opening course|Continuar seu curso de aberturas|Continuar el curso de aperturas|Продолжить курс по дебютам
Search the library…|Buscar na biblioteca…|Buscar en la biblioteca…|Поиск в библиотеке…
Search the library|Buscar na biblioteca|Buscar en la biblioteca|Поиск в библиотеке
Nothing here yet|Ainda não há nada aqui|Todavía no hay nada aquí|Здесь пока пусто
Clear filters|Limpar filtros|Borrar filtros|Сбросить фильтры
All ratings|Todos os ratings|Todas las puntuaciones|Любой рейтинг
Near my rating|Perto do meu rating|Cerca de mi puntuación|Около моего рейтинга
Category|Categoria|Categoría|Категория
Level|Nível|Nivel|Уровень
Try another category or search term.|Tente outra categoria ou termo de busca.|Prueba otra categoría u otro término de búsqueda.|Выберите другую категорию или измените запрос.
Concept lessons are on the way|Lições de conceitos a caminho|Lecciones de conceptos en preparación|Уроки по основам готовятся
Chess Review is a one-person project, and I’m still working on these lessons. I’m taking the time to make them clear, useful, and enjoyable. Thank you for your patience and for being here.|Chess Review é um projeto de uma só pessoa e ainda estou preparando estas lições. Quero que sejam claras, úteis e divertidas. Obrigado pela paciência e por estar aqui.|Chess Review es un proyecto de una sola persona y sigo preparando estas lecciones. Quiero que sean claras, útiles y entretenidas. Gracias por tu paciencia y por estar aquí.|Chess Review — проект одного человека, и я всё ещё работаю над этими уроками. Хочу сделать их понятными, полезными и увлекательными. Спасибо за терпение и за то, что вы здесь.
Fair enough|Tudo bem|De acuerdo|Ладно
Unacceptable|Inaceitável|Inaceptable|Неприемлемо
Whoa, nice mouse speed! Why don't you use that in some of your bullet games?|Nossa, que velocidade no mouse! Por que não usa isso nas partidas de bullet?|¡Vaya velocidad con el ratón! ¿Por qué no la usas en tus partidas bala?|Вот это скорость мыши! Почему бы не применить её в пуле?
Struggled|Com dificuldade|Con dificultad|Вызвало трудности
← Lesson library|← Biblioteca de lições|← Biblioteca de lecciones|← К списку уроков
{0}/{1} exercises passed|Exercícios concluídos: {0}/{1}|Ejercicios superados: {0}/{1}|Выполнено заданий: {0}/{1}
The idea|A ideia|La idea|Идея
Why it matters|Por que importa|Por qué importa|Почему это важно
Common mistakes|Erros comuns|Errores comunes|Типичные ошибки
Helpful first|Ajuda primeiro|Ayuda primero|Сначала подсказка
See it on the board →|Veja no tabuleiro →|Ver en el tablero →|Посмотреть на доске →
Watch the idea unfold|Veja a ideia em ação|Mira la idea en acción|Посмотрите, как работает идея
A useful contrast|Um contraste útil|Un contraste útil|Показательный контраст
Next example|Próximo exemplo|Siguiente ejemplo|Следующий пример
Example {0} of {1}|Exemplo {0} de {1}|Ejemplo {0} de {1}|Пример {0} из {1}
Put it into practice →|Colocar em prática →|Ponerlo en práctica →|Применить на практике →
Select squares|Selecione casas|Selecciona casillas|Выберите поля
Read the position|Leia a posição|Lee la posición|Оцените позицию
Play a move|Faça um lance|Haz una jugada|Сделайте ход
Choose one square.|Escolha uma casa.|Elige una casilla.|Выберите одно поле.
Select every matching square, then check your answer.|Selecione todas as casas que se encaixam e verifique a resposta.|Selecciona todas las casillas que encajen y comprueba la respuesta.|Выберите все подходящие поля и проверьте ответ.
Check selection|Verificar seleção|Comprobar selección|Проверить выбор
Show explanation|Mostrar explicação|Mostrar explicación|Показать объяснение
Next exercise|Próximo exercício|Siguiente ejercicio|Следующее упражнение
Revisit first exercise|Voltar ao primeiro exercício|Volver al primer ejercicio|К первому упражнению
Saved for another visit. A clean correct answer clears this exercise from your difficult list.|Salvo para outra visita. Uma resposta certa sem erros remove este exercício da lista de difíceis.|Guardado para otro día. Una respuesta correcta sin fallos quita el ejercicio de la lista de difíciles.|Сохранено на потом. Правильный ответ с первой попытки уберёт упражнение из списка трудных.
Lesson completed|Lição concluída|Lección completada|Урок завершён
You have passed every exercise. Return any time to practise again.|Você concluiu todos os exercícios. Volte quando quiser para praticar.|Superaste todos los ejercicios. Vuelve cuando quieras a practicar.|Вы выполнили все упражнения. Возвращайтесь в любое время для тренировки.
Validation was interrupted; no incorrect answer was recorded.|A verificação foi interrompida. Nenhum erro foi registrado.|La comprobación se interrumpió. No se registró ningún error.|Проверка прервана. Ошибка не записана.
Validation timed out. No incorrect answer was recorded.|A verificação demorou demais. Nenhum erro foi registrado.|Se agotó el tiempo de comprobación. No se registró ningún error.|Время проверки истекло. Ошибка не записана.
The validator is unavailable. No incorrect answer was recorded.|A verificação está indisponível. Nenhum erro foi registrado.|La comprobación no está disponible. No se registró ningún error.|Проверка недоступна. Ошибка не записана.
Checking your answer…|Verificando sua resposta…|Comprobando tu respuesta…|Проверка ответа…
First position|Primeira posição|Primera posición|Первая позиция
Previous position|Posição anterior|Posición anterior|Предыдущая позиция
Next position|Próxima posição|Siguiente posición|Следующая позиция
Last position|Última posição|Última posición|Последняя позиция
Move, e.g. Nf3 or e2e4|Lance, ex.: Nf3 ou e2e4|Jugada, p. ej., Nf3 o e2e4|Ход, например Nf3 или e2e4
Enter a chess move|Digite um lance|Introduce una jugada|Введите шахматный ход
That move is not legal here. Use algebraic notation or select a piece and destination.|Esse lance é ilegal nesta posição. Use notação algébrica ou selecione uma peça e a casa de destino.|Esa jugada no es legal. Usa notación algebraica o selecciona una pieza y su casilla de destino.|В этой позиции такой ход невозможен. Используйте алгебраическую нотацию или выберите фигуру и поле назначения.
Select a piece and destination, drag a piece, or type a move.|Selecione peça e destino, arraste uma peça ou digite o lance.|Selecciona pieza y destino, arrastra la pieza o escribe la jugada.|Выберите фигуру и поле, перетащите фигуру или введите ход.
Free board. Either colour can move. Use Left and Right arrow keys for move history.|Tabuleiro livre. Ambas as cores podem jogar. Use ← e → para o histórico de lances.|Tablero libre. Pueden jugar ambos colores. Usa ← y → para consultar el historial.|Свободная доска. Можно ходить за любой цвет. Используйте ← и → для просмотра истории.
Minimum|Mínimo|Mínimo|Минимум
Maximum|Máximo|Máximo|Максимум
Puzzle game modes|Modos de problemas|Modos de problemas|Режимы задач
Solve a puzzle|Resolver|Resolver|Решать
At your own pace|No seu ritmo|A tu ritmo|В своём темпе
Time attack|Contra o tempo|Contrarreloj|На время
Knockout|Eliminação|Eliminación|На выбывание
3 minutes · 3 lives|3 minutos · 3 vidas|3 minutos · 3 vidas|3 минуты · 3 жизни
One mistake ends the run.|Um erro encerra a tentativa.|Un error termina la partida.|Одна ошибка завершает раунд.
NO RUSH|SEM PRESSA|SIN PRISA|БЕЗ СПЕШКИ
180 SECONDS|180 SEGUNDOS|180 SEGUNDOS|180 СЕКУНД
SUDDEN DEATH|MORTE SÚBITA|MUERTE SÚBITA|ДО ОШИБКИ
Practise again|Treinar novamente|Volver a practicar|Тренироваться снова
No puzzles match. Widen the rating range or choose another type.|Nenhum problema encontrado. Amplie a faixa de rating ou escolha outro tipo.|No hay problemas que coincidan. Amplía el intervalo de puntuación o elige otro tipo.|Подходящих задач нет. Расширьте диапазон рейтинга или выберите другой тип.
Puzzle settings|Ajustes dos problemas|Ajustes de problemas|Настройки задач
Puzzle rating range|Faixa de rating dos problemas|Intervalo de puntuación de problemas|Диапазон рейтинга задач
Selected rating range|Faixa de rating selecionada|Intervalo de puntuación seleccionado|Выбранный диапазон рейтинга
{0} – {1} rating|Rating: {0}–{1}|Puntuación: {0}–{1}|Рейтинг: {0}–{1}
Puzzle types|Tipos de problema|Tipos de problema|Типы задач
{0} puzzles available|Problemas disponíveis: {0}|Problemas disponibles: {0}|Доступно задач: {0}
Statistics|Estatísticas|Estadísticas|Статистика
Your puzzle rating|Seu rating de problemas|Tu puntuación de problemas|Ваш рейтинг в задачах
Rating|Rating|Puntuación|Рейтинг
Peak rating|Maior rating|Máxima puntuación|Пиковый рейтинг
No rated puzzles yet|Ainda sem problemas com rating|Aún no hay problemas puntuados|Рейтинговых задач пока нет
Correct|Correto|Correcto|Верно
Incorrect|Incorreto|Incorrecto|Неверно
Time spent|Tempo gasto|Tiempo empleado|Затраченное время
By puzzle type|Por tipo de problema|Por tipo de problema|По типу задачи
Best streak|Melhor sequência|Mejor racha|Лучшая серия
Personal best|Recorde pessoal|Récord personal|Личный рекорд
personal best|recorde pessoal|récord personal|личный рекорд
Runs played|Tentativas|Intentos|Попытки
Average streak|Sequência média|Racha media|Средняя серия
Average score|Pontuação média|Puntuación media|Средний результат
puzzles per run|problemas por tentativa|problemas por intento|задач за попытку
Puzzles solved|Problemas resolvidos|Problemas resueltos|Решено задач
puzzles solved|problemas resolvidos|problemas resueltos|решено задач
across all runs|em todas as tentativas|en todos los intentos|за все попытки
Hardest solve|Solução mais difícil|Solución más difícil|Самая сложная задача
puzzle rating|rating do problema|puntuación del problema|рейтинг задачи
≈ {0} per attempt|≈ {0} por tentativa|≈ {0} por intento|≈ {0} за попытку
≈ {0} per run|≈ {0} por rodada|≈ {0} por ronda|≈ {0} за раунд
in a row|em sequência|seguidos|подряд
Recent runs|Tentativas recentes|Intentos recientes|Недавние попытки
Finish a run to see your scores here.|Conclua uma tentativa para ver seu resultado aqui.|Completa un intento para ver tu resultado aquí.|Завершите попытку, чтобы увидеть результат здесь.
Recent scores, oldest first|Resultados recentes, em ordem cronológica|Resultados recientes, en orden cronológico|Недавние результаты, от старых к новым
Return to puzzle overview|Voltar aos problemas|Volver a los problemas|К обзору задач
Back to puzzles|Voltar aos problemas|Volver a los problemas|К задачам
Opponent’s move|Lance do adversário|Jugada del rival|Ход соперника
Opponent’s turn|Vez do adversário|Turno del rival|Очередь соперника
Your turn|Sua vez|Tu turno|Ваш ход
Your opponent has replied.|O adversário respondeu.|El rival ha respondido.|Соперник ответил.
Timed challenge|Desafio cronometrado|Reto cronometrado|Испытание на время
Puzzle practice|Treino de problemas|Práctica de problemas|Тренировка задач
Time remaining|Tempo restante|Tiempo restante|Осталось времени
Finish challenge|Encerrar desafio|Terminar el reto|Завершить испытание
Ended early|Encerrado antes do fim|Terminado antes de tiempo|Завершено досрочно
Next puzzle →|Próximo problema →|Siguiente problema →|Следующая задача →
Next puzzle|Próximo problema|Siguiente problema|Следующая задача
Stockfish is unavailable.|Stockfish indisponível.|Stockfish no está disponible.|Stockfish недоступен.
No evaluation returned|Nenhuma avaliação retornada|No se obtuvo una evaluación|Оценка не получена
Analysis is unavailable. You can still move the pieces.|A análise está indisponível. Você ainda pode mover as peças.|El análisis no está disponible. Aún puedes mover las piezas.|Анализ недоступен. Вы по-прежнему можете двигать фигуры.
Evaluation unavailable|Avaliação indisponível|Evaluación no disponible|Оценка недоступна
Evaluation pending|Avaliação pendente|Evaluación pendiente|Ожидание оценки
Evaluation: {0}|Avaliação: {0}|Evaluación: {0}|Оценка: {0}
Best move|Melhor lance|Mejor jugada|Лучший ход
Time is up|O tempo acabou|Se acabó el tiempo|Время вышло
Correct move|Lance correto|Jugada correcta|Верный ход
Puzzle completed|Problema concluído|Problema completado|Задача завершена
Completed with assistance|Concluído com ajuda|Completado con ayuda|Решено с помощью
Solved!|Resolvido!|¡Resuelto!|Решено!
Solved|Resolvidos|Resueltos|Решено
Unsolved|Não resolvidos|Sin resolver|Не решено
You finished the line. The rating loss stays; further attempts do not change it.|Você concluiu a linha. A perda de rating permanece e outras tentativas não a alteram.|Completaste la línea. La pérdida de puntuación se mantiene y más intentos no la cambian.|Вы завершили вариант. Потеря рейтинга сохраняется и не меняется при следующих попытках.
Review the idea and try another puzzle without help.|Revise a ideia e tente outro problema sem ajuda.|Repasa la idea e intenta otro problema sin ayuda.|Разберите идею и попробуйте другую задачу без подсказок.
You found the complete continuation.|Você encontrou a continuação completa.|Encontraste la continuación completa.|Вы нашли всё продолжение.
Life lost|Você perdeu uma vida|Has perdido una vida|Жизнь потеряна
Wrong move|Lance incorreto|Jugada incorrecta|Неверный ход
That move is not the puzzle continuation. The position is restored.|Esse lance não é a continuação do problema. A posição foi restaurada.|Esa jugada no es la continuación del problema. Se ha restaurado la posición.|Этот ход не входит в решение. Исходная позиция восстановлена.
Your first mistake counts once; further attempts do not cost more rating.|Só o primeiro erro conta. Outras tentativas não tiram mais rating.|Solo cuenta el primer error. Los intentos siguientes no restan más puntos.|Учитывается только первая ошибка. Дальнейшие попытки не снижают рейтинг.
This is an unrated retry. Your rating stays the same.|Esta tentativa não vale rating. Sua pontuação permanece igual.|Este intento no puntúa. Tu puntuación se mantiene.|Это повтор без рейтинга. Ваш рейтинг не изменится.
Solution revealed. This is saved as an assisted solution.|Solução revelada. A resolução fica registrada como assistida.|Solución revelada. Se guarda como resolución con ayuda.|Решение показано. Задача сохранена как решённая с помощью.
All puzzles completed|Todos os problemas concluídos|Todos los problemas completados|Все задачи завершены
All puzzles in this run are complete|Todos os problemas da tentativa foram concluídos|Completaste todos los problemas de esta ronda|Все задачи раунда завершены
Current settings disable personal bests|As configurações atuais desativam recordes|Los ajustes actuales desactivan los récords|С текущими настройками рекорды не учитываются
Select “All types” and the full rating range to record your best.|Selecione “Todos os tipos” e toda a faixa de rating para registrar recordes.|Selecciona «Todos los tipos» y todo el intervalo de puntuación para registrar récords.|Выберите «Все типы» и полный диапазон рейтинга, чтобы учитывать рекорды.
Out of lives|Sem vidas|Sin vidas|Жизни закончились
Puzzle results|Resultados dos problemas|Resultados de problemas|Результаты задач
Puzzle rated {0}: {1}|Problema de rating {0}: {1}|Problema de puntuación {0}: {1}|Задача с рейтингом {0}: {1}
Replay puzzle rated {0}: {1}|Rever problema de rating {0}: {1}|Repetir problema de puntuación {0}: {1}|Повторить задачу с рейтингом {0}: {1}
Go!|Já!|¡Ya!|Старт!
Ready|Pronto|Listo|Готово
Knockout. One life. Get ready.|Eliminação. Uma vida. Prepare-se.|Eliminación. Una vida. Prepárate.|На выбывание. Одна жизнь. Приготовьтесь.
{0}. Go!|{0}. Já!|{0}. ¡Ya!|{0}. Старт!
Play again|Jogar novamente|Volver a jugar|Играть снова
{0}-minute challenge · {1}|Desafio de {0} min · {1}|Reto de {0} min · {1}|Испытание на {0} мин · {1}
A new personal best.|Novo recorde pessoal.|Nuevo récord personal.|Новый личный рекорд.
Good practice, well played.|Bom treino, muito bem.|Buena práctica, bien jugado.|Хорошая тренировка. Отличная игра.
Move accuracy|Precisão dos lances|Precisión de las jugadas|Точность ходов
Assisted solutions|Soluções com ajuda|Soluciones con ayuda|Решено с помощью
Skipped|Pulados|Omitidos|Пропущено
Only unassisted completions count toward your timed score. Each puzzle appeared once in this run.|Só soluções sem ajuda contam para o resultado cronometrado. Cada problema apareceu uma vez nesta tentativa.|Solo cuentan las soluciones sin ayuda para la puntuación cronometrada. Cada problema apareció una vez en esta ronda.|В зачёт идут только задачи, решённые без помощи. Каждая задача встречалась один раз за раунд.
Review missed puzzles|Rever problemas não resolvidos|Revisar problemas fallados|Разобрать нерешённые задачи
Try another challenge|Tentar outro desafio|Probar otro reto|Попробовать другое испытание
Ended on return to review|Encerrado ao voltar à revisão|Terminado al volver a la revisión|Завершено при возврате к разбору
Ended on navigation|Encerrado ao mudar de seção|Terminado al cambiar de sección|Завершено при переходе в другой раздел
Ended on return to puzzles|Encerrado ao voltar aos problemas|Terminado al volver a los problemas|Завершено при возврате к задачам
Family|Família|Familia|Семейство
Try another opening family or search term.|Tente outra família de aberturas ou termo de busca.|Prueba otra familia de aperturas u otro término de búsqueda.|Выберите другое семейство дебютов или измените запрос.
Opening navigation|Navegação da abertura|Navegación de la apertura|Навигация по дебюту
Return to opening library|Voltar à biblioteca de aberturas|Volver a la biblioteca de aperturas|К библиотеке дебютов
Opening moves|Lances da abertura|Jugadas de la apertura|Ходы дебюта
Move number|Número do lance|Número de jugada|Номер хода

# Playstyle setup, chapters, comparisons and sharing
Player profile|Perfil de jogador|Perfil de jugador|Профиль игрока
Player profile board|Tabuleiro do perfil|Tablero del perfil|Доска профиля
Shared player profile|Perfil compartilhado|Perfil compartido|Общий профиль игрока
Build your own|Criar o seu|Crea el tuyo|Создать свой
Build a profile|Crie um perfil|Crea un perfil|Создайте профиль
Build profile|Criar perfil|Crear perfil|Создать профиль
Your games, one story|Suas partidas, uma história|Tus partidas, una historia|Ваши партии — одна история
Your chess story, told on the board.|Sua história no xadrez, contada no tabuleiro.|Tu historia en el ajedrez, contada sobre el tablero.|Ваша шахматная история на доске.
Your games, one board.|Suas partidas em um tabuleiro.|Tus partidas en un tablero.|Ваши партии на одной доске.
Site|Site|Sitio|Сайт
Period|Período|Periodo|Период
From|De|Desde|С
To|Até|Hasta|По
Both|Ambos|Ambos|Оба сайта
Chess.com and Lichess|Chess.com e Lichess|Chess.com y Lichess|Chess.com и Lichess
Change|Alterar|Cambiar|Изменить
Change player|Alterar jogador|Cambiar jugador|Сменить игрока
Change player, site or period|Alterar jogador, site ou período|Cambiar jugador, sitio o periodo|Сменить игрока, сайт или период
Past 12 months|Últimos 12 meses|Últimos 12 meses|12 месяцев
All time|Todo o período|Todo el periodo|Всё время
Custom period|Outro período|Otro periodo|Свой период
Choose a start and end date.|Escolha as datas de início e fim.|Elige una fecha de inicio y otra de fin.|Выберите даты начала и окончания.
The end date must be on or after the start date.|A data final deve ser igual ou posterior à inicial.|La fecha de fin debe ser igual o posterior a la de inicio.|Дата окончания не может быть раньше даты начала.
Choose valid dates on or before today.|Escolha datas válidas até hoje.|Elige fechas válidas hasta el día de hoy.|Выберите допустимые даты не позднее сегодняшней.
Enter a {0} username.|Digite um nome de usuário do {0}.|Introduce un usuario de {0}.|Введите имя игрока на {0}.
That doesn't look like a {0} username.|Isso não parece um nome de usuário do {0}.|No parece un nombre de usuario de {0}.|Это имя не похоже на имя игрока на {0}.
No saved games for {0}.|Nenhuma partida salva de {0}.|No hay partidas guardadas de {0}.|У {0} нет сохранённых партий.
{0} could not be checked. The profile includes the available results.|Não foi possível verificar {0}. O perfil inclui os resultados disponíveis.|No se pudo comprobar {0}. El perfil incluye los resultados disponibles.|Не удалось проверить {0}. В профиль включены доступные результаты.
Finding your games…|Buscando suas partidas…|Buscando tus partidas…|Поиск ваших партий…
Finishing your profile…|Finalizando o perfil…|Terminando tu perfil…|Подготовка профиля…
Looking up the archive…|Consultando o arquivo…|Consultando el archivo…|Поиск в архиве…
Reading your games…|Lendo suas partidas…|Leyendo tus partidas…|Чтение партий…
Reading month {0} of {1}…|Lendo mês {0} de {1}…|Leyendo el mes {0} de {1}…|Чтение месяца {0} из {1}…
Replaying your games…|Reproduzindo suas partidas…|Reproduciendo tus partidas…|Воспроизведение партий…
Could not load this profile|Não foi possível carregar o perfil|No se pudo cargar el perfil|Не удалось загрузить профиль
Choose which games count|Escolher quais partidas contar|Elegir qué partidas cuentan|Выбрать учитываемые партии
Which games count|Partidas incluídas|Partidas incluidas|Учитываемые партии
Games to count|Partidas a contar|Partidas que cuentan|Партии для учёта
{0} left out|Excluídas: {0}|Excluidas: {0}|Исключено: {0}
Settings: {0} left out|Configurações: {0} excluídas|Ajustes: {0} excluidas|Настройки: исключено {0}
Load this player’s games to change which ones count.|Carregue as partidas do jogador para escolher quais contar.|Carga las partidas del jugador para elegir cuáles cuentan.|Загрузите партии игрока, чтобы выбрать, какие учитывать.
Load games|Carregar partidas|Cargar partidas|Загрузить партии
Colour|Cor|Color|Цвет
Rated games only|Só partidas com rating|Solo partidas puntuadas|Только рейтинговые партии
Leave out casual and unrated games|Excluir partidas casuais e sem rating|Excluir partidas informales y sin puntuación|Исключить товарищеские и нерейтинговые партии
Skip games under {0} moves|Pular partidas com menos de {0} lances|Omitir partidas de menos de {0} jugadas|Пропускать партии короче {0} ходов
Leave out games that ended almost at once: abandoned, early resignations, disconnects|Excluir partidas encerradas quase de imediato, por abandono, desistência ou desconexão|Excluir partidas que terminaron casi de inmediato por abandono, rendición o desconexión|Исключить партии, закончившиеся почти сразу: отмена, ранняя сдача или разрыв связи
Count games against bots|Contar partidas contra bots|Contar partidas contra bots|Учитывать партии с ботами
Include computer opponents where the site marks them|Incluir adversários identificados como computador|Incluir rivales que el sitio identifica como bots|Учитывать соперников, помеченных сайтом как боты
Leave out players|Excluir jogadores|Excluir jugadores|Исключить игроков
Leave out|Excluir|Excluir|Исключить
Opponents to leave out|Adversários a excluir|Rivales que se excluyen|Исключаемые соперники
Find an opponent|Buscar adversário|Buscar rival|Найти соперника
Find an opponent to leave out|Buscar um adversário para excluir|Buscar un rival para excluirlo|Найти соперника для исключения
Count your games against {0} again|Voltar a contar partidas contra {0}|Volver a contar las partidas contra {0}|Снова учитывать партии против {0}
Bring back {0}|Reincluir {0}|Volver a incluir a {0}|Вернуть {0}
Leave out your games against {0}|Excluir partidas contra {0}|Excluir partidas contra {0}|Исключить партии против {0}
No opponent by that name in this period.|Nenhum adversário com esse nome no período.|No hay ningún rival con ese nombre en este periodo.|За этот период нет соперника с таким именем.
No opponents in this period.|Nenhum adversário no período.|No hay rivales en este periodo.|За этот период соперников нет.
Delete|Excluir|Eliminar|Удалить
Delete profile data|Excluir dados do perfil|Eliminar datos del perfil|Удалить данные профиля
Remove every saved player, game summary and accuracy check from this browser|Remover todos os jogadores, resumos e análises salvos neste navegador|Eliminar todos los jugadores, resúmenes y comprobaciones guardados en el navegador|Удалить из браузера всех сохранённых игроков, сводки и проверки точности
Delete every saved player and accuracy check from this browser? This can’t be undone.|Excluir deste navegador todos os jogadores e verificações de precisão salvos? Esta ação é irreversível.|¿Eliminar de este navegador todos los jugadores y comprobaciones de precisión guardados? Esta acción es irreversible.|Удалить из этого браузера всех сохранённых игроков и проверки точности? Действие необратимо.
Profile data deleted|Dados do perfil excluídos|Datos del perfil eliminados|Данные профиля удалены
Nothing to delete|Nada a excluir|No hay nada que eliminar|Удалять нечего
Could not delete profile data|Falha ao excluir dados do perfil|No se pudieron eliminar los datos del perfil|Не удалось удалить данные профиля
Comparison|Comparação|Comparación|Сравнение
Compare|Comparar|Comparar|Сравнить
Compare with another player|Comparar com outro jogador|Comparar con otro jugador|Сравнить с другим игроком
Show another player you built a profile for, on this chapter|Mostrar neste capítulo outro jogador com perfil criado|Mostrar en este capítulo otro jugador con perfil creado|Показать в этой главе другого игрока с готовым профилем
Stop comparing|Parar comparação|Dejar de comparar|Закончить сравнение
Stop comparing with {0}|Parar comparação com {0}|Dejar de comparar con {0}|Закончить сравнение с {0}
Switch|Trocar|Cambiar|Перейти
Switch to|Trocar para|Cambiar a|Перейти к
Switch to {0}|Trocar para {0}|Cambiar a {0}|Перейти к {0}
No other players yet. Build a profile for someone else and they will appear here.|Ainda não há outros jogadores. Crie o perfil de outro jogador para vê-lo aqui.|Aún no hay otros jugadores. Crea el perfil de otro jugador para que aparezca aquí.|Других игроков пока нет. Создайте профиль другого игрока, и он появится здесь.
Finding your other players…|Buscando outros jogadores…|Buscando tus otros jugadores…|Поиск других игроков…
Back to the start|Voltar ao início|Volver al inicio|К началу
Back to the start: change player, site or period|Voltar ao início para alterar jogador, site ou período|Volver al inicio para cambiar jugador, sitio o periodo|К началу: сменить игрока, сайт или период
Back to the chapter|Voltar ao capítulo|Volver al capítulo|К главе
Close this game and show the chapter again (Esc)|Fechar a partida e voltar ao capítulo (Esc)|Cerrar la partida y volver al capítulo (Esc)|Закрыть партию и вернуться к главе (Esc)
Choose which games to count|Escolher partidas a contar|Elegir las partidas que cuentan|Выбрать партии для учёта
Slides|Páginas|Páginas|Страницы
Profile chapters|Capítulos do perfil|Capítulos del perfil|Главы профиля
Previous chapter|Capítulo anterior|Capítulo anterior|Предыдущая глава
Next chapter|Próximo capítulo|Siguiente capítulo|Следующая глава
Previous slide|Página anterior|Página anterior|Предыдущая страница
Next slide|Próxima página|Siguiente página|Следующая страница
Intro|Introdução|Introducción|Введение
Overview|Visão geral|Resumen|Обзор
Results|Resultados|Resultados|Результаты
Months|Meses|Meses|Месяцы
Legend twin|Seu sósia lendário|Tu leyenda afín|На кого вы похожи
You vs. typical|Você vs. a média|Tú frente a la media|Вы и средний игрок
Top opponent|Principal adversário|Rival principal|Главный соперник
Best wins|Melhores vitórias|Mejores victorias|Лучшие победы
Comebacks|Viradas|Remontadas|Спасённые партии
Play times|Horários de jogo|Horarios de juego|Время игры
Move time|Tempo por lance|Tiempo por jugada|Время на ход
Endings|Desfechos|Desenlaces|Исходы
Mate in one|Mate em um|Mate en una|Мат в один ход
Games and results|Partidas e resultados|Partidas y resultados|Партии и результаты
Time control|Controle de tempo|Control de tiempo|Контроль времени
Rating game mode|Modalidade do rating|Modalidad de puntuación|Режим рейтинга
Rating over time|Evolução do rating|Evolución de la puntuación|Динамика рейтинга
Rating over time · {0}|Evolução do rating · {0}|Evolución de la puntuación · {0}|Динамика рейтинга · {0}
Rating over time. Hover or use left and right arrows to inspect points.|Evolução do rating. Passe o mouse ou use as setas para ver os pontos.|Evolución de la puntuación. Pasa el ratón o usa las flechas para ver los puntos.|Динамика рейтинга. Наведите указатель или используйте стрелки для просмотра точек.
Hover over the chart to see a date and rating.|Passe o mouse no gráfico para ver a data e o rating.|Pasa el ratón por el gráfico para ver la fecha y la puntuación.|Наведите указатель на график, чтобы увидеть дату и рейтинг.
Current rating|Rating atual|Puntuación actual|Текущий рейтинг
Rated games|Partidas com rating|Partidas puntuadas|Рейтинговые партии
No games.|Nenhuma partida.|No hay partidas.|Партий нет.
Not enough games|Partidas insuficientes|No hay suficientes partidas|Недостаточно партий
Try another time control to see this chapter.|Tente outro controle de tempo para ver este capítulo.|Prueba otro control de tiempo para ver este capítulo.|Выберите другой контроль времени, чтобы открыть главу.
Try All or another time control to see this chapter.|Escolha Todos ou outro controle de tempo para ver o capítulo.|Elige Todo u otro control de tiempo para ver el capítulo.|Выберите «Все» или другой контроль времени, чтобы открыть главу.
Your openings|Suas aberturas|Tus aperturas|Ваши дебюты
Most played|Mais jogada|Más jugada|Самый частый
Highest win rate|Maior taxa de vitórias|Mayor tasa de victorias|Наибольший процент побед
Lowest win rate|Menor taxa de vitórias|Menor tasa de victorias|Наименьший процент побед
Win rate|Taxa de vitórias|Tasa de victorias|Процент побед
Sort openings|Ordenar aberturas|Ordenar aperturas|Сортировать дебюты
Show this line on the board|Mostrar esta linha no tabuleiro|Mostrar esta línea en el tablero|Показать вариант на доске
The legend you play like|A lenda que joga como você|La leyenda a la que te pareces|На кого из легенд похожа ваша игра
You vs. a typical player|Você e um jogador típico|Tú frente a un jugador típico|Вы и типичный игрок
You against a typical player|Você e um jogador típico|Tú frente a un jugador típico|Вы и типичный игрок
Typical|Típico|Típico|Типичный
Your rates against a typical player, most unusual first|Suas taxas contra as de um jogador típico, começando pelas mais incomuns|Tus tasas frente a un jugador típico, empezando por las más inusuales|Ваши показатели и показатели типичного игрока, от самых необычных
Most-played opponent|Adversário mais frequente|Rival más frecuente|Самый частый соперник
Your best wins|Suas melhores vitórias|Tus mejores victorias|Ваши лучшие победы
Longest win streak|Maior sequência de vitórias|Mayor racha de victorias|Самая длинная серия побед
Longest unbeaten run|Maior série invicta|Mayor racha invicta|Самая длинная серия без поражений
Wins and draws in a row|Vitórias e empates seguidos|Victorias y tablas seguidas|Победы и ничьи подряд
Wins v. 100+ higher|Vitórias contra 100+ a mais|Victorias ante 100+ puntos más|Победы над соперниками на 100+ выше
Quickest checkmate|Mate mais rápido|Jaque mate más rápido|Самый быстрый мат
Comebacks and blown leads|Viradas e vantagens perdidas|Remontadas y ventajas perdidas|Спасённые партии и упущенный перевес
Converted when 3+ up|Vitórias com 3+ de vantagem|Victorias con ventaja de 3+|Победы при перевесе 3+
Saved when 3+ down|Salvas com 3+ de desvantagem|Salvadas con desventaja de 3+|Спасено при отставании на 3+
Wins from 3+ down|Vitórias com 3+ de desvantagem|Victorias con desventaja de 3+|Победы при отставании на 3+
When you play|Quando você joga|Cuándo juegas|Когда вы играете
Active days|Dias ativos|Días activos|Активные дни
Longest session|Sessão mais longa|Sesión más larga|Самая долгая сессия
Busiest weekday|Dia mais ativo|Día más activo|Самый активный день недели
Busiest hours|Horários mais ativos|Horas más activas|Часы наибольшей активности
Time per move|Tempo por lance|Tiempo por jugada|Время на ход
Clock habits|Uso do relógio|Uso del reloj|Работа с часами
Wins on time|Vitórias no tempo|Victorias por tiempo|Победы по времени
Losses on time|Derrotas no tempo|Derrotas por tiempo|Поражения по времени
Games in time trouble|Partidas com pouco tempo|Partidas en apuros de tiempo|Партии в цейтноте
Ahead on the clock|À frente no relógio|Con ventaja de tiempo|Перевес по времени
Accuracy over time|Evolução da precisão|Evolución de la precisión|Динамика точности
Average accuracy|Precisão média|Precisión media|Средняя точность
Most accurate game|Partida mais precisa|Partida más precisa|Самая точная партия
Big drops per 100 moves|Grandes perdas a cada 100 lances|Grandes caídas por 100 jugadas|Грубых потерь на 100 ходов
Then|Antes|Antes|Тогда
Now|Agora|Ahora|Сейчас
Waiting for the accuracy engine…|Aguardando motor de precisão…|Esperando al motor de precisión…|Ожидание движка…
Checking accuracy · {0} checked|Verificando precisão · {0} verificadas|Comprobando precisión · {0} comprobadas|Проверка точности · проверено {0}
Starting the accuracy check…|Iniciando a verificação de precisão…|Iniciando la comprobación de precisión…|Запуск проверки точности…
Checking accuracy: {0} of {1} games|Verificando precisão: {0} de {1} partidas|Comprobando precisión: {0} de {1} partidas|Проверка точности: {0} из {1} партий
The engine is busy with another accuracy check. Try again when it finishes.|O motor está ocupado com outra verificação. Tente quando ela terminar.|El motor está ocupado con otra comprobación. Vuelve a intentarlo cuando termine.|Движок занят другой проверкой точности. Повторите попытку после её завершения.
The accuracy check could not start. Try again.|A verificação de precisão não iniciou. Tente novamente.|No se pudo iniciar la comprobación de precisión. Vuelve a intentarlo.|Не удалось начать проверку точности. Повторите попытку.
Runs in the background. The chart fills in as games finish.|Roda em segundo plano. O gráfico se preenche à medida que cada partida termina.|Se ejecuta en segundo plano. El gráfico se completa conforme terminan las partidas.|Проверка идёт в фоне. График пополняется по мере обработки партий.
Under 1 min|Menos de 1 min|Menos de 1 min|Меньше 1 мин
under a minute left|menos de um minuto restante|queda menos de un minuto|осталось меньше минуты
Every game this choice would look at is already checked at this depth or deeper. Pick more games or a deeper check.|Todas as partidas desta seleção já foram verificadas nesta profundidade ou além. Escolha mais partidas ou uma análise mais profunda.|La selección ya se comprobó a esta profundidad o superior. Elige más partidas o una comprobación más profunda.|Все выбранные партии уже проверены на этой или большей глубине. Выберите больше партий или увеличьте глубину.
No games to check in this period yet.|Ainda não há partidas para verificar no período.|Aún no hay partidas que comprobar en este periodo.|За этот период пока нет партий для проверки.
Measured on this computer|Medido neste computador|Medido en este equipo|Измерено на этом компьютере
Estimated time|Tempo estimado|Tiempo estimado|Расчётное время
Games to check|Partidas a verificar|Partidas por comprobar|Партий для проверки
Check accuracy|Verificar precisão|Comprobar precisión|Проверить точность
Check again, deeper|Verificar com mais profundidade|Comprobar a mayor profundidad|Проверить глубже
Check more games|Verificar mais partidas|Comprobar más partidas|Проверить больше партий
How your games end|Como suas partidas terminam|Cómo terminan tus partidas|Как заканчиваются ваши партии
Resignation|Desistência|Rendición|Сдача
On time|No tempo|Por tiempo|По времени
Abandoned|Abandono|Abandono|Брошена
Agreement|Acordo|Acuerdo|Соглашение
Repetition|Repetição|Repetición|Повторение
Stalemate|Afogamento|Ahogado|Пат
Insufficient material|Material insuficiente|Material insuficiente|Недостаток материала
50-move rule|Regra dos 50 lances|Regla de las 50 jugadas|Правило 50 ходов
Mates found|Mates encontrados|Mates encontrados|Найдено матов
Mates missed|Mates perdidos|Mates omitidos|Упущено матов
Mate-in-one chances|Chances de mate em um|Oportunidades de mate en una|Возможности мата в один ход
Games with a mate in one|Partidas com mate em um|Partidas con mate en una|Партий с матом в один ход
Games with a mate missed|Partidas com mate perdido|Partidas con mate omitido|Партий с упущенным матом
Replay|Rever|Repetir|Повторить
Show the portrait|Mostrar o retrato|Mostrar el retrato|Показать портрет
Portrait of {0}, made of chess pieces|Retrato de {0}, feito de peças de xadrez|Retrato de {0}, hecho con piezas de ajedrez|Портрет {0} из шахматных фигур
Photo: {0}|Foto: {0}|Foto: {0}|Фото: {0}
View this game|Ver esta partida|Ver esta partida|Посмотреть партию
View game|Ver partida|Ver partida|Смотреть партию
View|Ver|Ver|Смотреть
Open this game on its site, in a new tab|Abrir esta partida no site, em outra aba|Abrir la partida en su sitio, en otra pestaña|Открыть партию на её сайте в новой вкладке
No moves available|Nenhum lance disponível|No hay jugadas disponibles|Ходы недоступны
Loading moves…|Carregando lances…|Cargando jugadas…|Загрузка ходов…
Moves unavailable|Lances indisponíveis|Jugadas no disponibles|Ходы недоступны
Could not load the moves for this game.|Não foi possível carregar os lances desta partida.|No se pudieron cargar las jugadas de esta partida.|Не удалось загрузить ходы партии.
Could not load the moves for this game. Try again or open the game link.|Não foi possível carregar os lances. Tente novamente ou abra o link da partida.|No se pudieron cargar las jugadas. Reintenta o abre el enlace de la partida.|Не удалось загрузить ходы. Повторите попытку или откройте ссылку на партию.
Previous move (Home: start)|Lance anterior (Home: início)|Jugada anterior (Inicio: principio)|Предыдущий ход (Home: начало)
Next move (End: last move)|Próximo lance (End: último lance)|Siguiente jugada (Fin: última jugada)|Следующий ход (End: последний ход)
Share your results|Compartilhar resultados|Compartir tus resultados|Поделиться результатами
Share with a friend|Compartilhar com um amigo|Compartir con un amigo|Поделиться с другом
Review on {0}|Avaliar no {0}|Dejar una reseña en {0}|Оставить отзыв в {0}
Hi, i'm the dev.|Oi, sou o desenvolvedor.|Hola, soy el desarrollador.|Привет! Я разработчик.
I built Chess Review to help anyone, at any level, get better at chess.|Criei o Chess Review para ajudar qualquer pessoa, em qualquer nível, a jogar melhor.|Creé Chess Review para ayudar a cualquier persona, de cualquier nivel, a mejorar en ajedrez.|Я создал Chess Review, чтобы помочь шахматистам любого уровня играть лучше.
It's 100% free and open source, with no ads or marketing budget, so the only way it reaches new players is through word of mouth.|É totalmente gratuito e de código aberto, sem anúncios ou orçamento de marketing. Novos jogadores só descobrem o projeto por indicação.|Es totalmente gratis y de código abierto, sin publicidad ni presupuesto de marketing. La única forma de llegar a más jugadores es el boca a boca.|Это бесплатный проект с открытым кодом, без рекламы и бюджета на продвижение. Новые игроки узнают о нём только по рекомендациям.
If you've enjoyed it, sharing it with a friend or leaving a quick review would mean a lot, and it's the best way to help other players find it.|Se gostou, compartilhe com alguém ou deixe uma avaliação. Isso ajuda muito outros jogadores a conhecerem o projeto.|Si te ha gustado, compártelo con alguien o deja una reseña. Así ayudas mucho a que otros jugadores lo encuentren.|Если вам понравилось, поделитесь расширением с другом или оставьте отзыв. Так другие игроки смогут о нём узнать.

# Puzzle themes, exercises and opening study
Fundamentals|Fundamentos|Fundamentos|Основы
Tactics|Tática|Táctica|Тактика
Mating patterns|Padrões de mate|Patrones de mate|Матовые комбинации
Pawn structures|Estruturas de peões|Estructuras de peones|Пешечные структуры
Positional play|Jogo posicional|Juego posicional|Позиционная игра
Defense|Defesa|Defensa|Защита
Endgames|Finais|Finales|Эндшпили
Introductory|Inicial|Inicial|Начальный
Intermediate|Intermediário|Intermedio|Средний
Mate in two|Mate em dois|Mate en dos|Мат в два хода
Forks|Garfo|Dobles|Вилки
Pins|Cravadas|Clavadas|Связки
Skewers|Espetos|Enfiladas|Сквозные удары
Discovered attacks|Ataques descobertos|Ataques a la descubierta|Вскрытые нападения
Promotion|Promoção|Promoción|Превращение
Loose pieces|Peças soltas|Piezas sueltas|Незащищённые фигуры
Sacrifices|Sacrifícios|Sacrificios|Жертвы
Back-rank mates|Mates do corredor|Mates del pasillo|Маты по последней горизонтали
Develop your pieces|Desenvolva suas peças|Desarrolla tus piezas|Развивайте фигуры
Control the center|Controle o centro|Controla el centro|Контролируйте центр
Castle with a purpose|Roque com um objetivo|Enroca con un propósito|Рокировка с целью
Forks and double attacks|Garfos e ataques duplos|Dobles y ataques dobles|Вилки и двойные удары
Absolute pins|Cravadas absolutas|Clavadas absolutas|Абсолютные связки
Checkmate or stalemate?|Xeque-mate ou afogamento?|¿Jaque mate o ahogado?|Мат или пат?
Back-rank mates and luft|Mate do corredor e casa de fuga|Mate del pasillo y casilla de escape|Мат по последней горизонтали и форточка
Smothered mate|Mate sufocado|Mate de la coz|Спёртый мат
Isolated pawns|Peões isolados|Peones aislados|Изолированные пешки
Doubled pawns|Peões dobrados|Peones doblados|Сдвоенные пешки
Pawn chains and their bases|Cadeias de peões e suas bases|Cadenas de peones y sus bases|Пешечные цепи и их основания
Passed pawns|Peões passados|Peones pasados|Проходные пешки
Open games|Jogos abertos|Aperturas abiertas|Открытые дебюты
Queen’s pawn games|Jogos de peão da dama|Aperturas de peón de dama|Дебюты ферзевой пешки
Semi-open games|Jogos semiabertos|Aperturas semiabiertas|Полуоткрытые дебюты
Indian defenses|Defesas indianas|Defensas indias|Индийские защиты
Flank openings|Aberturas de flanco|Aperturas de flanco|Фланговые дебюты
Italian Game|Abertura Italiana|Apertura italiana|Итальянская партия
King's Knight Opening: Normal Variation|Abertura do Cavalo do Rei: Variante Normal|Apertura del caballo de rey: variante normal|Дебют королевского коня: нормальный вариант
Ruy Lopez|Abertura Espanhola|Apertura española|Испанская партия
Scotch Game|Abertura Escocesa|Apertura escocesa|Шотландская партия
Queen’s Gambit|Gambito da Dama|Gambito de dama|Ферзевый гамбит
Slav Defense|Defesa Eslava|Defensa eslava|Славянская защита
London System|Sistema Londres|Sistema de Londres|Лондонская система
Sicilian Defense|Defesa Siciliana|Defensa siciliana|Сицилианская защита
French Defense|Defesa Francesa|Defensa francesa|Французская защита
Caro–Kann Defense|Defesa Caro–Kann|Defensa Caro–Kann|Защита Каро — Канн
King’s Indian Defense|Defesa Índia do Rei|Defensa india de rey|Староиндийская защита
Nimzo–Indian Defense|Defesa Nimzo-Índia|Defensa nimzoindia|Защита Нимцовича
English Opening|Abertura Inglesa|Apertura inglesa|Английское начало
Vienna Game|Abertura Vienense|Apertura vienesa|Венская партия
King’s Gambit|Gambito do Rei|Gambito de rey|Королевский гамбит
Four Knights Game|Abertura dos Quatro Cavalos|Apertura de los cuatro caballos|Дебют четырёх коней
Petrov Defense|Defesa Petrov|Defensa Petrov|Русская партия
Philidor Defense|Defesa Philidor|Defensa Philidor|Защита Филидора
Ponziani Opening|Abertura Ponziani|Apertura Ponziani|Дебют Понциани
Danish Gambit|Gambito Dinamarquês|Gambito danés|Северный гамбит
Scandinavian Defense|Defesa Escandinava|Defensa escandinava|Скандинавская защита
Pirc Defense|Defesa Pirc|Defensa Pirc|Защита Пирца
Modern Defense|Defesa Moderna|Defensa moderna|Современная защита
Alekhine Defense|Defesa Alekhine|Defensa Alekhine|Защита Алехина
Semi-Slav Defense|Defesa Semieslava|Defensa semieslava|Полуславянская защита
Tarrasch Defense|Defesa Tarrasch|Defensa Tarrasch|Защита Тарраша
Chigorin Defense|Defesa Chigorin|Defensa Chigorin|Защита Чигорина
Trompowsky Attack|Ataque Trompowsky|Ataque Trompowsky|Атака Тромповского
Colle System|Sistema Colle|Sistema Colle|Система Колле
Queen’s Indian Defense|Defesa Índia da Dama|Defensa india de dama|Новоиндийская защита
Grünfeld Defense|Defesa Grünfeld|Defensa Grünfeld|Защита Грюнфельда
Modern Benoni|Benoni Moderna|Benoni moderna|Модерн-Бенони
Benko Gambit|Gambito Benko|Gambito Benko|Волжский гамбит
Catalan Opening|Abertura Catalã|Apertura catalana|Каталонское начало
Réti Opening|Abertura Réti|Apertura Réti|Дебют Рети
Dutch Defense|Defesa Holandesa|Defensa holandesa|Голландская защита
Bird Opening|Abertura Bird|Apertura Bird|Дебют Бёрда
Quiet development|Desenvolvimento tranquilo|Desarrollo tranquilo|Спокойное развитие
Two Knights Defense|Defesa dos Dois Cavalos|Defensa de los dos caballos|Защита двух коней
Closed setup|Sistema fechado|Sistema cerrado|Закрытый вариант
Exchange Variation|Variante das trocas|Variante del cambio|Разменный вариант
Declined|Recusado|Rehusado|Отказанный
Accepted|Aceito|Aceptado|Принятый
Exchange|Trocas|Cambio|Размен
Main setup|Esquema principal|Esquema principal|Основной вариант
Classical development|Desenvolvimento clássico|Desarrollo clásico|Классическое развитие
Against a kingside fianchetto|Contra o fianqueto do rei|Contra el fianchetto de rey|Против королевского фианкетто
Plans|Planos|Planes|Планы
Structure|Estrutura|Estructura|Структура
Mistakes|Erros|Errores|Ошибки
Tactic|Tática|Táctica|Тактика
Studying as|Estudando de|Estudiando con|Изучение за
Study as White|Estudar de brancas|Estudiar con blancas|Изучать за белых
Study as Black|Estudar de pretas|Estudiar con negras|Изучать за чёрных
White plans|Planos das brancas|Planes de las blancas|Планы белых
Black plans|Planos das pretas|Planes de las negras|Планы чёрных
White develops rapidly and can prepare c3 and d4. Black develops symmetrically, challenges the center and castles.|As brancas se desenvolvem rapidamente e podem preparar c3 e d4. As pretas se desenvolvem de forma simétrica, disputam o centro e rocam.|Las blancas se desarrollan rápido y pueden preparar c3 y d4. Las negras se desarrollan de forma simétrica, disputan el centro y enrocan.|Белые быстро развивают фигуры и могут подготовить c3 и d4. Чёрные развиваются симметрично, борются за центр и рокируют.
The e4/e5 center leaves the d-pawns flexible; a later d4 break can open central files.|O centro e4/e5 deixa os peões de d flexíveis. Um avanço posterior para d4 pode abrir colunas centrais.|El centro e4/e5 permite flexibilidad a los peones de d. Una ruptura posterior con d4 puede abrir columnas centrales.|Центр e4/e5 сохраняет гибкость пешек d. Последующий прорыв d4 может открыть центральные вертикали.
Attacking f7 before completing development can leave the attacking pieces stranded.|Atacar f7 antes de completar o desenvolvimento pode deixar as peças atacantes sem apoio.|Atacar f7 antes de completar el desarrollo puede dejar las piezas atacantes sin apoyo.|Нападение на f7 до завершения развития может оставить атакующие фигуры без поддержки.
Claim central space and open the bishop.|Ganhe espaço no centro e abra a diagonal do bispo.|Gana espacio central y abre la diagonal del alfil.|Займите пространство в центре и откройте диагональ слону.
Match White’s center.|Espelhe o centro das brancas.|Iguala el centro de las blancas.|Ответьте симметрично в центре.
Develop while attacking e5.|Desenvolva com ataque a e5.|Desarrolla atacando e5.|Развивайте фигуру с нападением на e5.
Defend e5 with development.|Defenda e5 desenvolvendo uma peça.|Defiende e5 desarrollando una pieza.|Защитите e5, развивая фигуру.
Aim the bishop at f7.|Aponte o bispo para f7.|Apunta el alfil a f7.|Направьте слона на f7.
Develop toward the center.|Desenvolva em direção ao centro.|Desarrolla hacia el centro.|Развивайте фигуру к центру.
Shelter the king and activate the rook.|Proteja o rei e ative a torre.|Resguarda al rey y activa la torre.|Укройте короля и активизируйте ладью.
Support e5 and prepare to castle.|Apoie e5 e prepare o roque.|Apoya e5 y prepara el enroque.|Укрепите e5 и подготовьте рокировку.
Open lines for development.|Abra linhas para o desenvolvimento.|Abre líneas para el desarrollo.|Откройте линии для развития.
Establish central space.|Ganhe espaço no centro.|Gana espacio en el centro.|Займите пространство в центре.
Make the king safer.|Deixe o rei mais seguro.|Pon al rey a salvo.|Обезопасьте короля.
Secure the king.|Proteja o rei.|Pon al rey a salvo.|Обезопасьте короля.
Claim the center.|Ocupe o centro.|Ocupa el centro.|Займите центр.
Contest it.|Dispute o centro.|Disputa el centro.|Оспаривайте центр.
Prepare castling.|Prepare o roque.|Prepara el enroque.|Подготовьте рокировку.

# Additional analysis and profile readouts
Insights|Comentários|Comentarios|Разбор хода
Play best moves|Jogar melhores lances|Jugar mejores jugadas|Показать лучшие ходы
Quality|Qualidade|Calidad|Качество
Chess.com username|Usuário do Chess.com|Usuario de Chess.com|Имя на Chess.com
Lichess username|Usuário do Lichess|Usuario de Lichess|Имя на Lichess
Earlier {0} usernames|Usuários anteriores de {0}|Usuarios anteriores de {0}|Прежние имена на {0}
{0} game|{0} partida|{0} partida|Партия: {0}
{0} games|{0} partidas|{0} partidas|Партий: {0}
game found|partida encontrada|partida encontrada|партия найдена
games found|partidas encontradas|partidas encontradas|найдено партий
Runner-up: {0}, {1}.|Segundo lugar: {0}, {1}.|Segundo lugar: {0}, {1}.|Второй результат: {0}, {1}.
{0} games per day|{0} partidas por dia|{0} partidas al día|Партий в день: {0}
{0} wins in a row|{0} vitórias seguidas|{0} victorias seguidas|Побед подряд: {0}
{0} min on {1}|{0} min em {1}|{0} min el {1}|{0} мин · {1}
{0} per move|{0} por lance|{0} por jugada|{0} на ход
{0} checkmates delivered|Xeques-mates dados: {0}|Jaques mate dados: {0}|Поставлено матов: {0}
Month by month|Mês a mês|Mes a mes|По месяцам
Quarter by quarter|Trimestre a trimestre|Trimestre a trimestre|По кварталам
Year by year|Ano a ano|Año a año|По годам
Active days in a row|Dias ativos seguidos|Días activos seguidos|Активных дней подряд
Most games in one day|Mais partidas em um dia|Mayor número de partidas en un día|Больше всего партий за день
Bigger dot: more games|Ponto maior: mais partidas|Punto más grande: más partidas|Крупнее точка — больше партий
Greener: higher win rate|Mais verde: mais vitórias|Más verde: mayor tasa de victorias|Зеленее — выше процент побед
Won|Vitórias|Victorias|Победы
Drew|Empates|Tablas|Ничьи
Lost|Derrotas|Derrotas|Поражения
Mate|Mate|Mate|Мат
Resign|Desistência|Rendición|Сдача
Time|Tempo|Tiempo|Время
Hours played|Horas jogadas|Horas jugadas|Часов за доской
Moves made|Lances feitos|Jugadas realizadas|Сделано ходов
Pieces captured|Peças capturadas|Piezas capturadas|Взято фигур
Checks given|Xeques dados|Jaques dados|Дано шахов
Your week|Sua semana|Tu semana|Ваша неделя
Night owl|Notívago|Noctámbulo|Сова
Early bird|Madrugador|Madrugador|Жаворонок
Weekend player|Jogador de fim de semana|Jugador de fin de semana|Игрок выходного дня
Morning player|Jogador da manhã|Jugador de mañana|Утренний игрок
Afternoon player|Jogador da tarde|Jugador de tarde|Дневной игрок
Evening player|Jogador da noite|Jugador de noche|Вечерний игрок
Monday|Segunda-feira|Lunes|Понедельник
Tuesday|Terça-feira|Martes|Вторник
Wednesday|Quarta-feira|Miércoles|Среда
Thursday|Quinta-feira|Jueves|Четверг
Friday|Sexta-feira|Viernes|Пятница
Saturday|Sábado|Sábado|Суббота
Sunday|Domingo|Domingo|Воскресенье
Wins by checkmate|Vitórias por mate|Victorias por jaque mate|Победы матом
Wins by resignation|Vitórias por desistência|Victorias por rendición|Победы сдачей соперника
Favourite finisher|Finalização favorita|Mate favorito|Любимый мат
You found it every time.|Você encontrou o mate todas as vezes.|Encontraste el mate todas las veces.|Вы находили мат каждый раз.
{0} to play and mate|{0} jogam e dão mate|Juegan {0} y dan mate|Мат ходом за {0}
Checkmate. All {0} puzzles solved.|Xeque-mate. Os {0} problemas foram resolvidos.|Jaque mate. Resolviste los {0} problemas.|Мат. Решены все задачи: {0}.
Show all your results as one board of squares|Mostrar todos os resultados em um só tabuleiro|Mostrar todos los resultados en un tablero|Показать все результаты на одной доске
Chart how your games went, oldest first|Mostrar resultados no gráfico em ordem cronológica|Mostrar resultados en el gráfico por orden cronológico|Показать результаты на графике от старых к новым
Back to your overall results|Voltar aos resultados gerais|Volver a los resultados generales|К общим результатам
View your results over time|Ver seus resultados ao longo do tempo|Ver la evolución de tus resultados|Просмотреть динамику результатов

# Analysis summaries, badges, tooltips and study controls
Study →|Estudar →|Estudiar →|Изучить →
{0} of {1} moves|Lance {0} de {1}|Jugada {0} de {1}|Ход {0} из {1}
White opening · {0} variations · Introductory|De brancas · {0} variantes · Inicial|Con blancas · {0} variantes · Inicial|За белых · Вариантов: {0} · Начальный
White opening · {0} variations · Intermediate|De brancas · {0} variantes · Intermediário|Con blancas · {0} variantes · Intermedio|За белых · Вариантов: {0} · Средний
White opening · {0} variations · Advanced|De brancas · {0} variantes · Avançado|Con blancas · {0} variantes · Avanzado|За белых · Вариантов: {0} · Продвинутый
Black opening · {0} variations · Introductory|De pretas · {0} variantes · Inicial|Con negras · {0} variantes · Inicial|За чёрных · Вариантов: {0} · Начальный
Black opening · {0} variations · Intermediate|De pretas · {0} variantes · Intermediário|Con negras · {0} variantes · Intermedio|За чёрных · Вариантов: {0} · Средний
Black opening · {0} variations · Advanced|De pretas · {0} variantes · Avançado|Con negras · {0} variantes · Avanzado|За чёрных · Вариантов: {0} · Продвинутый
No timer · 1 life|Sem cronômetro · 1 vida|Sin cronómetro · 1 vida|Без таймера · 1 жизнь
Checkmate. The king has no legal escape.|Xeque-mate. O rei não tem saída.|Jaque mate. El rey no tiene escapatoria.|Мат. У короля нет защиты.
Stalemate: there are no legal moves, but the king is not in check.|Afogamento: não há lances legais e o rei não está em xeque.|Ahogado: no hay jugadas legales y el rey no está en jaque.|Пат: допустимых ходов нет, а король не под шахом.
A stronger move was available.|Havia um lance mais forte.|Había una jugada más fuerte.|Был ход сильнее.
You found Stockfish's top move.|Você encontrou o melhor lance do Stockfish.|Encontraste la mejor jugada de Stockfish.|Вы нашли лучший ход Stockfish.
They found Stockfish's top move.|O adversário encontrou o melhor lance do Stockfish.|El rival encontró la mejor jugada de Stockfish.|Соперник нашёл лучший ход Stockfish.
Exactly what Stockfish would play.|É o lance que o Stockfish faria.|Es la jugada que haría Stockfish.|Именно так сыграл бы Stockfish.
Spot on: the engine's first choice.|Na mosca: a primeira escolha do motor.|Justo la primera opción del motor.|В точку: первый выбор движка.
Stockfish's first choice in this position.|Primeira escolha do Stockfish nesta posição.|Primera opción de Stockfish en esta posición.|Первый выбор Stockfish в этой позиции.
The engine's first choice here.|Primeira escolha do motor nesta posição.|Primera opción del motor en esta posición.|Первый выбор движка в этой позиции.
The engine's top move here.|Melhor lance do motor nesta posição.|Mejor jugada del motor en esta posición.|Лучший ход движка в этой позиции.
A well-known opening move.|Um lance de abertura conhecido.|Una jugada de apertura conocida.|Известный дебютный ход.
Standard opening theory.|Teoria de abertura padrão.|Teoría de apertura habitual.|Стандартная теория дебютов.
A main-line opening move.|Um lance da linha principal.|Una jugada de la línea principal.|Ход основного дебютного варианта.
Known opening theory here.|Posição conhecida da teoria.|Posición conocida de la teoría.|Известная теоретическая позиция.
A sacrifice that Stockfish rates as sound.|Um sacrifício que o Stockfish considera correto.|Un sacrificio que Stockfish considera correcto.|Корректная жертва по оценке Stockfish.
A strong reply that punishes their mistake.|Uma resposta forte que pune o erro do adversário.|Una respuesta fuerte que castiga el error del rival.|Сильный ответ на ошибку соперника.
A strong reply that punishes your mistake.|Uma resposta forte que pune o seu erro.|Una respuesta fuerte que castiga tu error.|Сильный ответ на вашу ошибку.
A strong response to the previous mistake.|Uma resposta forte ao erro anterior.|Una respuesta fuerte al error anterior.|Сильный ответ на предыдущую ошибку.
A precise move that keeps the position on track.|Um lance preciso que conserva a posição.|Una jugada precisa que mantiene la posición.|Точный ход, сохраняющий позицию.
Nearly as strong as the top engine move.|Quase tão forte quanto o melhor lance do motor.|Casi tan fuerte como la mejor jugada del motor.|Почти как лучший ход движка.
Close to the engine's first choice.|Perto da primeira escolha do motor.|Cerca de la primera opción del motor.|Близко к первому выбору движка.
A playable move, with a stronger option available.|Um lance jogável, mas havia uma opção mais forte.|Una jugada viable, aunque había una opción más fuerte.|Играбельный ход, но был вариант сильнее.
Playable, though there was a stronger option.|Jogável, embora houvesse uma opção mais forte.|Viable, aunque había una opción más fuerte.|Играбельно, хотя был ход сильнее.
Waiting for analysis of this move.|Aguardando a análise deste lance.|Esperando el análisis de esta jugada.|Ожидание анализа этого хода.
Explore the available engine continuation.|Explore a continuação do motor.|Explora la continuación del motor.|Посмотрите продолжение движка.
The only legal move.|O único lance legal.|La única jugada legal.|Единственный допустимый ход.
You now have a forced mate in {0}.|Você tem mate forçado em {0}.|Tienes mate forzado en {0}.|У вас форсированный мат в {0}.
This allows mate in {0} for White.|Isso permite mate em {0} para as brancas.|Permite mate en {0} a las blancas.|Белые могут поставить мат в {0}.
This allows mate in {0} for Black.|Isso permite mate em {0} para as pretas.|Permite mate en {0} a las negras.|Чёрные могут поставить мат в {0}.
This allows mate in {0} for your opponent.|Seu adversário pode dar mate em {0}.|Tu rival puede dar mate en {0}.|Соперник может поставить мат в {0}.
You are still facing a forced mate.|Você ainda está diante de um mate forçado.|Sigues ante un mate forzado.|Вам по-прежнему грозит форсированный мат.
They are still facing a forced mate.|O adversário ainda está diante de um mate forçado.|El rival sigue ante un mate forzado.|Сопернику по-прежнему грозит форсированный мат.
White is still facing a forced mate.|As brancas ainda estão diante de um mate forçado.|Las blancas siguen ante un mate forzado.|Белым по-прежнему грозит форсированный мат.
Black is still facing a forced mate.|As pretas ainda estão diante de um mate forçado.|Las negras siguen ante un mate forzado.|Чёрным по-прежнему грозит форсированный мат.
This allows|Isso permite|Esto permite|Это допускает
You can reply|Você pode responder com|Puedes responder con|Вы можете ответить
Better was|Melhor era|Mejor era|Сильнее было
Their best was|O melhor do adversário era|Lo mejor para el rival era|Сильнее за соперника было
, stopping the mate.|, evitando o mate.|, evitando el mate.|, предотвращая мат.
, checkmate.|, com mate.|, con mate.|, с матом.
This misses|Isso deixa escapar|Esto deja escapar|Упущено
Your best reply is|Sua melhor resposta é|Tu mejor respuesta es|Ваш лучший ответ
Their best reply is|A melhor resposta do adversário é|La mejor respuesta del rival es|Лучший ответ соперника
White's best reply is|A melhor resposta das brancas é|La mejor respuesta de las blancas es|Лучший ответ белых
Black's best reply is|A melhor resposta das pretas é|La mejor respuesta de las negras es|Лучший ответ чёрных
White takes the center, freeing the bishop on {0}.|As brancas ocupam o centro e liberam o bispo em {0}.|Las blancas ocupan el centro y liberan el alfil de {0}.|Белые занимают центр, освобождая слона на {0}.
Black takes the center, freeing the bishop on {0}.|As pretas ocupam o centro e liberam o bispo em {0}.|Las negras ocupan el centro y liberan el alfil de {0}.|Чёрные занимают центр, освобождая слона на {0}.
White grabs the center, freeing the bishop on {0}.|As brancas ocupam o centro e liberam o bispo em {0}.|Las blancas ocupan el centro y liberan el alfil de {0}.|Белые занимают центр, освобождая слона на {0}.
Black grabs the center, freeing the bishop on {0}.|As pretas ocupam o centro e liberam o bispo em {0}.|Las negras ocupan el centro y liberan el alfil de {0}.|Чёрные занимают центр, освобождая слона на {0}.
White takes space in the center.|As brancas ganham espaço no centro.|Las blancas ganan espacio en el centro.|Белые занимают пространство в центре.
Black takes space in the center.|As pretas ganham espaço no centro.|Las negras ganan espacio en el centro.|Чёрные занимают пространство в центре.
White develops the knight, controlling {0}.|As brancas desenvolvem o cavalo e controlam {0}.|Las blancas desarrollan el caballo y controlan {0}.|Белые развивают коня и контролируют {0}.
Black develops the knight, controlling {0}.|As pretas desenvolvem o cavalo e controlam {0}.|Las negras desarrollan el caballo y controlan {0}.|Чёрные развивают коня и контролируют {0}.
White develops the knight toward the center, eyeing {0}.|As brancas desenvolvem o cavalo para o centro, mirando {0}.|Las blancas desarrollan el caballo hacia el centro, con la vista en {0}.|Белые развивают коня к центру с прицелом на {0}.
Black develops the knight toward the center, eyeing {0}.|As pretas desenvolvem o cavalo para o centro, mirando {0}.|Las negras desarrollan el caballo hacia el centro, con la vista en {0}.|Чёрные развивают коня к центру с прицелом на {0}.
Castle kingside|Roque curto|Enroque corto|Короткая рокировка
Castle queenside|Roque longo|Enroque largo|Длинная рокировка
Evaluation · {0} · White’s perspective|Avaliação · {0} · ponto de vista das brancas|Evaluación · {0} · perspectiva de las blancas|Оценка · {0} · за белых
Better: {0} →|Melhor: {0} →|Mejor: {0} →|Сильнее: {0} →
A strong, sound piece sacrifice with a lasting material investment. Ordinary trades, offers repaid by a short capture sequence, and unnecessary sacrifices in clearly winning positions do not count.|Sacrifício correto de peça com investimento duradouro de material. Trocas comuns, recuperações imediatas e sacrifícios desnecessários em posições ganhas não contam.|Sacrificio correcto de pieza con inversión duradera de material. No cuentan los cambios corrientes, la recuperación inmediata ni los sacrificios innecesarios en posiciones ganadas.|Корректная жертва фигуры с долговременной отдачей материала. Обычные размены, быстрый возврат материала и лишние жертвы в выигранной позиции не учитываются.
An only-good move that capitalises on the opponent's mistake or blunder.|O único lance bom que aproveita um erro do adversário.|La única buena jugada que aprovecha un error del rival.|Единственный сильный ход, использующий ошибку соперника.
Exactly the engine's top move — the best possible move in the position (also shown for forced, only-legal moves).|A primeira escolha do motor na posição. Inclui os lances legais únicos e forçados.|La primera opción del motor en la posición. Incluye las jugadas únicas y forzadas.|Первый выбор движка в позиции. Сюда входят вынужденные единственные ходы.
A known opening move — the resulting position is in the bundled opening book.|Lance de abertura conhecido. A posição resultante consta do livro incorporado.|Jugada de apertura conocida. La posición resultante figura en el libro incluido.|Известный дебютный ход. Полученная позиция есть во встроенной книге дебютов.
Missed chance: the opponent erred and you failed to punish it — or you let a forced mate slip.|Chance perdida: o adversário errou e você não aproveitou, ou você deixou escapar um mate forçado.|Oportunidad perdida: no aprovechaste un error del rival o dejaste escapar un mate forzado.|Упущенная возможность: вы не использовали ошибку соперника или упустили форсированный мат.

# More library and review details
Import|Importar|Importar|Импорт
Import recent games from Chess.com or Lichess|Importar partidas recentes do Chess.com ou Lichess|Importar partidas recientes de Chess.com o Lichess|Импортировать недавние партии с Chess.com или Lichess
Importing games|Importando partidas|Importando partidas|Импорт партий
For {0} games of typical length|Para {0} partidas de duração típica|Para {0} partidas de duración normal|Для партий обычной длины: {0}
{0} game at depth {1}|{0} partida na profundidade {1}|{0} partida a profundidad {1}|Партия: {0}, глубина {1}
{0} games at depth {1}|{0} partidas na profundidade {1}|{0} partidas a profundidad {1}|Партий: {0}, глубина {1}
Game archive|Arquivo de partidas|Archivo de partidas|Архив партий
Game review|Revisão da partida|Revisión de la partida|Разбор партии
Only one move was legal.|Havia apenas um lance legal.|Solo había una jugada legal.|Был только один допустимый ход.
White's perspective|Do ponto de vista das brancas|Desde la perspectiva de las blancas|С точки зрения белых
White’s perspective|Do ponto de vista das brancas|Desde la perspectiva de las blancas|С точки зрения белых
No position selected|Nenhuma posição selecionada|Ninguna posición seleccionada|Позиция не выбрана
Retry|Tentar novamente|Reintentar|Повторить
How much your moves gave away on average compared with the engine’s best move. Lower is better. 100 centipawns is roughly one pawn. Forced moves and mate scores are left out.|O quanto seus lances cederam em média em relação à melhor escolha do motor. Quanto menor, melhor. 100 centipeões equivalem a cerca de um peão. Lances forçados e avaliações de mate ficam de fora.|Lo que cedieron tus jugadas en promedio frente a la mejor opción del motor. Cuanto menor, mejor. 100 centipeones equivalen a un peón. No se incluyen las jugadas forzadas ni las evaluaciones de mate.|Средняя потеря по сравнению с лучшим ходом движка. Чем меньше, тем лучше. 100 сантипешек — это примерно пешка. Вынужденные ходы и оценки мата исключены.
`;

export function workspaceMessages(language) {
  const column = ["pt-BR", "es", "ru"].indexOf(language) + 1;
  return Object.fromEntries(rows.split("\n").filter(line => line && !line.startsWith("#")).map(line => {
    const fields = line.split("|").map(field => field.replaceAll("\\n", "\n"));
    return [fields[0], fields[column]];
  }));
}
