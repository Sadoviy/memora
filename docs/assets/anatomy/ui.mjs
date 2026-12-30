import {icon,button,esc,asset} from './icons.mjs'
import {layers,modes,views,regions} from './library.mjs'

const thumb=k=>`<img draggable="false" alt="" src="${asset(k+'.webp')}">`
const radio=(k,v)=>`<button data-mode="${k}">${v}</button>`
export function shell(){
  return `
  <link rel="stylesheet" href="${asset('atlas.css')}">
  <link rel="stylesheet" href="${asset('routes.css')}">
  <div id="atlas">
    <button id="shade" data-do="close-panel" aria-label="Закрыть список" hidden></button>
    <aside id="panel" aria-label="Анатомический указатель">
      <div class="panel-top">
        <div class="panel-title"><span class="atlas-emblem">${icon('anatomy',24)}</span><h1>Анатомия</h1>
          ${button('help','question','Управление и источники')}
          ${button('close-panel','close','Закрыть указатель')}
        </div>
        <div id="searchbar">${icon('search')}<input type="search" id="query" placeholder="Поиск на русском или латыни" autocomplete="off" spellcheck="false" aria-label="Поиск на русском или латыни"><kbd>/</kbd>${button('clear','close','Очистить поиск','','hidden')}</div>
        <div id="browserTitle"></div>
      </div>
      <div id="records" tabindex="-1"></div>
      <div class="panel-foot">${button('help','book','Справка и источники','Справка')}${button('animation-menu','library','Каталог анимаций','Анимации')}<span id="statusCount"></span></div>
    </aside>
    <aside id="routePanel" aria-label="Маршруты" hidden></aside>
    <section id="stage" aria-label="Модель тела">
      <div id="halo"></div>
      <canvas id="model" tabindex="0" aria-label="Модель тела. Стрелки вращают, плюс и минус меняют масштаб. Shift со стрелками перемещает. Home возвращает исходный вид."></canvas>
      <canvas id="veil" aria-hidden="true"></canvas>
      <canvas id="trace" aria-hidden="true" hidden></canvas>
      <div id="routeLocator">
        <button id="routeMap" type="button" data-route="route-map" hidden aria-haspopup="dialog" aria-label="Открыть карту маршрута" title="Открыть карту маршрута">
          <canvas aria-hidden="true"></canvas><i aria-hidden="true"></i>
        </button>
        <button id="nearBranches" type="button" data-route="branches" hidden aria-haspopup="dialog" title="Боковые ветви рядом" aria-label="Боковые ветви рядом">
          ${icon('fork',16)}<span>Ветви</span><b></b>
        </button>
        <button id="backBranch" type="button" data-route="back-branch" hidden title="Вернуться к развилке" aria-label="Вернуться к развилке">
          ${icon('back',16)}<span>Назад</span>
        </button>
        <button id="ionGuide" type="button" data-route="ion-guide" hidden aria-label="Открыть расчёт токов натрия и калия в волокне" title="Открыть расчёт сигнала">
          <strong>Na⁺ <span>внутрь</span></strong><i></i>
          <strong>K⁺ <span>наружу</span></strong><i></i>
          <span>Сигнал ${icon('next',13)}</span>
        </button>
      </div>
      <div id="routeView" role="group" aria-label="Что видно на модели" hidden></div>
      <div id="routeHint" hidden></div>
      <div id="player" hidden></div>
      <svg id="leaders" aria-hidden="true" width="100%" height="100%"></svg>
      <div id="pins"></div>
      <div id="tip" hidden></div>
      <div id="top">
        <div class="where">
          ${button('panel','search','Поиск и области тела','Анатомия')}
          <button data-do="region-menu" aria-expanded="false" aria-controls="regionMenu"><span id="scope">Всё тело</span>${icon('down',15)}</button>
          ${button('routes','play','Анимации крови, нервных импульсов и мышц','Анимации')}
          <div class="popup" id="regionMenu" hidden>${Object.entries(regions).map(([k,[v]])=>`<button data-area="${k}">${esc(v)}</button>`).join('')}</div>
        </div>
        <div class="options">
          ${button('pins','pins','Метки на модели','Метки','aria-pressed="true"')}
          ${button('palette','palette','Цвета структур','Цвета','aria-pressed="false"')}
          ${button('expand','expand','Развернуть атлас','','aria-pressed="false"')}
        </div>
      </div>
      <div id="modeBar" hidden>${Object.entries(modes).map(([k,v])=>radio(k,v)).join('')}</div>
      <div id="actionBar" hidden></div>
      <div id="sectionBar" hidden>
        <button id="openBeat" data-do="routes" data-mode-link="cycle" hidden>${icon('heartbeat',17)}Сердечный цикл</button>
        <select id="planes" aria-label="Какие структуры показать" hidden></select>
        ${button('section','section','Показать срез','Срез','aria-pressed="false"')}
        <input id="depth" type="range" min="1" max="99" value="50" hidden aria-label="Глубина среза в процентах">
      </div>
      <div id="skinBar" hidden>
        <label for="skinAmount">Кожа</label>
        <input id="skinAmount" type="range" min="0" max="85" step="5" value="30" aria-label="Непрозрачность кожи, в процентах">
        <output for="skinAmount" id="skinValue">30%</output>
        ${button('skin-off','close','Убрать слой кожи')}
      </div>
      <div id="compareBar" role="group" aria-label="Сравнение слоёв" hidden>
        <button data-side="left"></button>
        ${button('swap','swap','Поменять слои местами')}
        <button data-side="right"></button>
        ${button('end-compare','close','Завершить сравнение')}
      </div>
      <div id="split" role="slider" aria-orientation="horizontal" aria-label="Граница слоёв" aria-valuemin="8" aria-valuemax="92" aria-valuenow="50" tabindex="0" hidden>${icon('slider',22)}</div>
      <div id="sideTools">
        <div id="zoom">
          ${button('plus','more','Приблизить')}
          ${button('minus','less','Отдалить')}
          ${button('pan','move','Перемещение модели','', 'aria-pressed="false"')}
          ${button('fit','aim','Вписать модель')}
        </div>
        ${button('layers','layers','Настроить слои','Слои','aria-expanded="false" aria-controls="layerMenu"')}
      </div>
      ${button('routes','play','Анимации крови, нервных импульсов и мышц','Анимации','id="mobileRoutes"')}
      <div id="angles">
        <button data-do="view-menu" aria-label="Выбрать ракурс" aria-controls="viewMenu" aria-expanded="false">
          <span class="orientation"><span class="gimbal"><i></i><i></i><i></i></span></span><span id="angle">Обзор</span>${icon('up',13)}
        </button>
        <div class="popup" id="viewMenu" hidden>${views.map(([name],i)=>`<button data-view="${i}">${thumb(i?'view-'+i:'bone')}<span>${esc(name)}</span>${i?'':icon('reset',15)}</button>`).join('')}</div>
      </div>
      <div class="popup" id="layerMenu" hidden>
        <div class="pop-title"><b id="layerTitle">Видимые слои</b>${button('layers','close','Закрыть слои')}</div>
        <div id="checks"></div>
        ${button('compare','compare','Сравнить слои','Сравнить слои')}
        <button class="restore" data-do="restore">${icon('reset',16)} Исходный состав</button>
      </div>
      <div id="dock" aria-label="Системы тела" role="group">
        ${Object.entries(layers).map(([k,v])=>`<button data-layer="${k}" aria-label="${v.ru}" title="${v.sub}">${thumb(k)}<span>${v.ru}</span></button>`).join('')}
      </div>
      <div id="instruction"><span class="mouse"></span>Вращайте мышью<span>·</span>Колесо меняет масштаб</div>
      <div id="selectedPin" hidden></div>
      <article id="card" hidden aria-labelledby="selectedRu"></article>
      <div id="loading" role="status"><span class="spinner"></span><span>Загружаем модель…</span></div>
      <div id="failure" hidden role="alert"></div>
      <div id="speech" class="sr" aria-live="polite"></div>
    </section>
    <dialog id="dialog" aria-labelledby="dialogTitle"></dialog>
    <dialog id="routeDialog" aria-labelledby="routeTitle"></dialog>
    <dialog id="reader" aria-labelledby="plateTitle" aria-describedby="plateName"></dialog>
    <dialog id="bookDialog" aria-labelledby="booksTitle"></dialog>
  </div>`
}
export function infoMarkup(){
  return `<header class="dialogBar"><h2 id="dialogTitle">Об атласе</h2>${button('close-dialog','close','Закрыть справку')}</header>
  <div class="reading">
   <h3>Анимации</h3>
   <p>Выбери мышцу в атласе и нажми «Посмотреть сокращение» или «Анимации». В списке «Все мышцы» можно искать по русскому или латинскому названию и выбирать сторону тела. Для сосочковых мышц откроется сердце с клапанами, для ресничных — модель аккомодации глаза.</p>
   <p>Кнопка «Сравнить» ставит рядом две позы в одном масштабе. «Ход волокон» показывает примерную линию тяги. Процент рядом с ней отражает изменение длины этой линии в модели. Для части мышц можно перейти к движению сустава или к дыханию.</p>
   <p>Открой «Анимации» и выбери кровь, сердце, импульс или мышцы. В карточках доступных структур есть переход сразу к связанному с ними пути. Меняй точки А и Б в списке или на линиях модели. Прицел приближает текущий этап. Коснись полосы времени, чтобы остановиться на нужном моменте.</p>
   <p>Значок микроскопа открывает увеличенный фрагмент сосуда, капилляра или нервного волокна. Здесь можно рассмотреть газообмен и передачу возбуждения между клетками. «К маршруту» возвращает к прежнему моменту. В режиме «Импульс» выбери «К мышце», чтобы увидеть двигательную команду и перейти к самому движению.</p>
   <p>У отдельных органов есть дополнительные препараты. Их можно вращать и изучать в разрезе. Препараты получены от разных людей. Они открываются отдельно от основной модели.</p>
   <h3>Как рассмотреть деталь</h3>
   <p>Поверни тело одним пальцем или мышью. Сведи два пальца или прокрути колесо для изменения масштаба. Двигай два пальца вместе для перемещения. Двойное касание приближает выбранную структуру.</p>
   <p>Подключи свои тома Синельникова в PDF. Книги открываются на этом устройстве. Нажми на номер страницы в пояснении, чтобы увидеть рисунок. Листай стрелками, увеличивай двумя пальцами или двойным касанием. Закрытие страницы вернёт тебя к модели.</p>
   <div class="book-tools"><button data-do="volumes">Подключить тома PDF</button><button data-do="animation-menu">К каталогу анимаций</button></div>
   <p>Выбери область слева или найди структуру по русскому или латинскому названию. Для глубоких структур атлас приглушит соседние ткани. Кнопка «Отдельно» оставляет на экране выбранную структуру. Если в карточке есть «Части кости», открой список и выбери название или нажми на метку. Бирюзовая подсветка покажет примерные границы этой части.</p>
   <p>В карточках с кнопкой «Прикрепления» можно перейти от мышцы или связки к месту контакта с костью либо хрящом. На изолированной кости этот список открывает одноимённая вкладка. Нажми на запись, чтобы увидеть цветной участок и пояснение.</p>
   <p>Кнопка «Показать вместе» в пояснении оставляет в кадре связанные структуры. Например, можно проследить ход мышцы вместе с её сухожилием и увидеть кости, к которым она крепится. Для части мышц показаны только известные связи.</p>
   <p>В пояснении к мышце разверни «Иннервацию» или «Кровоснабжение». По названию нерва или артерии можно найти связанные мышцы. Если известно только положение сосуда рядом с мышцей, в карточке есть раздел «Сосудистый ориентир».</p>
   <p>В слое «Кожа» выбери «Разрез». Нажми на номер, чтобы прочитать пояснение. Кнопка «Отдельно» оставляет в кадре одну структуру. Чтобы открыть разрез сразу, набери в поиске «потовая железа» или «glandula sudorifera».</p>
   <p>Внизу можно сменить систему. Кнопка «Слои» позволяет одновременно показать несколько тканей. В разделе «Голова» доступны четыре вида черепа. Стороны всегда указаны относительно самого человека.</p>
   <p>Чтобы увидеть, как мышца или кость расположена под кожей, открой «Слои» на общей модели и включи «Кожа». Закрой меню и отрегулируй прозрачность ползунком. В таком режиме нажатие выбирает структуру под кожей.</p>
   <p>Для сравнения открой «Слои» и нажми «Сравнить слои». Перемести ползунок влево или вправо. Выбери название над моделью и нажми на другую систему внизу, чтобы изменить эту сторону сравнения.</p>
   <p><kbd>/</kbd> Поиск · <kbd>Esc</kbd> Назад · <kbd>Home</kbd> Вписать · <kbd>+</kbd> <kbd>−</kbd> Масштаб. Когда модель в фокусе, стрелки вращают её, а с <kbd>Shift</kbd> перемещают.</p>
   <h3>Материалы</h3>
   <p>Р. Д. Синельников и соавторы, «Атлас анатомии человека», т. 1–4. В карточках приведены номера рисунков и печатных страниц. Для некоторых элементов указаны общий вид или дополнительный источник.</p>
   <p><a href="https://fipat.library.dal.ca/ta2/" target="_blank" rel="noopener noreferrer">FIPAT · Terminologia Anatomica</a> · <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/5-1-layers-of-the-skin" target="_blank" rel="noopener noreferrer">OpenStax · Строение кожи</a></p>
   <h3>Границы точности</h3>
   <p>Последовательность этапов отражает один из возможных путей. Микрососуды, рецепторные поля, проекции проводящих путей и некоторые ветви реконструированы. Толщина линии, размер клеток, время и цвет меняются для наглядности. Скорость, давление и силу движения по ним измерять нельзя.</p>
   <p>Отдельные стенки, створки клапанов, контуры частей кишечника и области прикрепления приближённые. Местами встречаются пересечения тканей и упрощения костных каналов. Срез поверхности показывает контур модели. На послойных препаратах видны только структуры, выделенные в исходных данных.</p>
   <p>Костный слой охватывает все <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/7-1-divisions-of-the-skeletal-system" target="_blank" rel="noopener noreferrer">206 костей стандартного взрослого скелета</a>. Выделить можно 238 объектов. У грудины по отдельности показаны три части. Дополнительно доступны 28 зубов без третьих моляров и две группы сесамовидных костей стоп.</p>
   <p>Это учебная реконструкция. Часть пучков, мест перехода в сухожилие и мелких отверстий показана условно. Некоторые элементы объединены, другие разделены на части. В разделе хрящей отдельно показана детская зона роста вертлужной впадины.</p>
   <p>Места прикрепления показаны выборочно. Цветной участок обозначает примерную зону контакта тканей в модели. Несколько мышц могут иметь общее сухожилие. Расположение мелких удерживателей стопы схематично. Ход длинного и короткого сгибателей II–V пальцев стопы реконструирован по анатомическим ориентирам.</p>
   <p>Условная поверхность кожи разделена на топографические области. Границы приблизительны. Учебный разрез кожи дан без масштаба. Рисунок волокон на поверхностях служит для наглядности. Модель не предназначена для диагностики и хирургических измерений.</p>
   <h3>Авторы 3D-модели</h3>
   <p><a target="_blank" rel="noopener noreferrer" href="https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html">HuBMAP Human Reference Atlas v1.2</a>, K. Browne, H. Schlehlein, B. W. Herr II, E. Quardokus, A. Bueckle и K. Börner, Visible Human Male, U.S. National Library of Medicine. Почки, лёгкие, глаза, поджелудочная железа, спинной мозг.</p>
   <p><a target="_blank" rel="noopener noreferrer" href="https://doi.org/10.48539/HBM929.XKCL.339">3D Reference Organ for Brain, Male, v1.3</a>, K. Browne, H. Schlehlein, Allen Institute, Ding et al. (2016). Проверка названий по Allen Human Reference Atlas – 3D, 2020, RRID:SCR_017764. Исправлены метки восьми пар. Парные структуры этого препарата зеркальны.</p>
   <p><a target="_blank" rel="noopener noreferrer" href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html">BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International</a>. Версия 4.0, сегменты печени, ветви сосудов и протоков.</p>
   <p><a target="_blank" rel="noopener noreferrer" href="https://zenodo.org/records/4362584">OpenEar, Delta</a>, D. M. Sieber, S. A. W. Andersen, M. S. Sørensen, P. T. Mikkelsen (2021). Детали правого уха. Перечисленные дополнительные препараты получены по <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. В Memora изменены ориентация, группировка, подписи и материалы поверхностей.</p>
   <p><a target="_blank" rel="noopener noreferrer" href="https://github.com/Z-Anatomy/Models-of-human-anatomy">Z-Anatomy — The libre 3D atlas of anatomy</a>, Gauthier Kervyn, Marcin Zielinski. Модели из <a target="_blank" rel="noopener noreferrer" href="https://github.com/LluisV/Z-Anatomy/tree/PC-Version/Resources/Models/FBX">сборки Lluís Vinent Juanico</a>. <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</p>
   <p><a target="_blank" rel="noopener noreferrer" href="https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc/meshes">BodyParts3D 4.3</a> © The Database Center for Life Science · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by-sa/2.1/jp/">CC BY-SA 2.1 Japan</a>. По образцам FJ1385M, FJ1387M, FJ1389M и FJ1511M восстановлены по две ладонные межкостные мышцы и по три червеобразные мышцы стопы с каждой стороны. Конечный участок сухожилия длинного разгибателя большого пальца стопы показан схематично.</p>
   <p>В Memora изменены группировка сеток, материалы, освещение, детализация при движении и наружная поверхность. Добавлены интерактивные метки. Производная геометрия и её изображения доступны по <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</p>
   <p>Технологии · <a target="_blank" rel="noopener" href="${asset('three-license.txt')}">Three.js</a> · <a target="_blank" rel="noopener" href="${asset('meshoptimizer-license.txt')}">meshoptimizer</a></p>
  </div>`
}
export const regionRow=(k,count)=>`<button class="area" data-area="${k}"><span class="thumbnail">${thumb('area-'+k)}</span><span class="primary">${regions[k][0]}</span><span class="count">${count}</span>${icon('next',15)}</button>`
