# Анализ и план улучшения дизайна сайта `docs/` (Jekyll)

**Дата:** 2026-11-25
**Объект анализа:** статический сайт документации/лендинг расширения — `https://watchlater.alxple.com/` (исходники в `docs/`)
**Методология:** скиллы `frontend-design`, `frontend-skill`, `tailwind-design-system`, `ui-ux-pro-max`, `web-design-guidelines` + live-аудит прода через Chrome DevTools (Lighthouse, performance trace, замер веса ресурсов и размеров тач-таргетов).

---

## 1. Резюме

Сайт **технически очень крепкий**: Lighthouse даёт **100/100/100/100** (Accessibility, Best Practices, SEO, Agentic Browsing; 50 пройдено / 0 провалено), производительность отличная (**LCP 290 ms, CLS 0.00**), A11y-структура (skip-link, `aria-live`, семантика, focus-visible) сделана правильно.

Проблема не в качестве исполнения, а в **дизайнерской идентичности**: страница собрана из шаблонных приёмов и читается как «сгенерированный лендинг SaaS» — а не как страница конкретного инструмента. Ключевой парадокс: **самый сильный актив (живое интерактивное демо расширения) спрятан в третьей секции и обесценен тройными дисклеймерами**, при этом **реальные скриншоты уже лежат в репозитории и не используются на сайте**.

Стратегия плана: не ломать то, что уже на 100 (перф, SEO, a11y), и потратить силы на: (1) бренд и первый экран, (2) снятие «шаблонных тэллов», (3) единую дизайн-систему токенов, (4) аккуратную оптимизацию шрифтов.

---

## 2. Факты о текущем состоянии

### 2.1. Стек и сборка

| Что | Где | Значение |
|---|---|---|
| Генератор | [\_config.yml](file:///d:/WebDev/Watch-Later-button/docs/_config.yml) | Jekyll, плагины `jekyll-seo-tag`, `jekyll-sitemap`, `jekyll-feed` |
| CSS | [tailwind.config.js](file:///d:/WebDev/Watch-Later-button/docs/tailwind.config.js), [tailwind-input.css](file:///d:/WebDev/Watch-Later-button/docs/assets/css/tailwind-input.css) | Tailwind **v3.4.17** (`docs/package.json:19`), JS-конфиг + CSS-слой токенов |
| Шрифт | `tailwind-input.css:6-49` | Только Inter, self-hosted, веса 400/500/600/700/800 |
| Темизация | `tailwind-input.css:65-104`, [custom-head.html](file:///d:/WebDev/Watch-Later-button/docs/_includes/custom-head.html#L3-L16) | `data-theme="dark"` + localStorage, FOUC-guard инлайн-скриптом |
| Деплой | [deploy-docs.yml](file:///d:/WebDev/Watch-Later-button/.github/workflows/deploy-docs.yml) | GitHub Actions → rsync `docs/_site/` |

### 2.2. Измеренные показатели (прод, Chrome DevTools)

**Lighthouse (desktop, navigation):**
- Accessibility **100** · Best Practices **100** · SEO **100** · Agentic Browsing **100**
- 50 аудитов пройдено, 0 провалено.

**Performance trace (cold load, cache bypass):**
- LCP **290 ms** (TTFB 49 ms + render delay 241 ms), **CLS 0.00**
- Инсайты к рассмотрению: `DOMSize`, `RenderBlocking` (оценка экономии FCP/LCP = 0 ms).

**Вес ресурсов (13 запросов):**

| Ресурс | Байт | Доля |
|---|---:|---:|
| 5 × Inter `.woff2` (400/500/600/700/800) | **122 644** | **~87 %** |
| `tailwind.css` (minified) | 9 457 | 6.7 % |
| `popup.html` (iframe демо) | 5 415 | 3.8 % |
| `host.js` | 2 175 | 1.5 % |
| SVG (brand-иконки) | 2 315 | 1.6 % |

**DOM и компоненты:**
- 398 элементов, максимальная глубина 12, высота страницы 6 430 px, **8 секций `<section>`**
- 10 `<script>` (из них **8 инлайн**), 1 stylesheet
- Консоль: **пусто** (ошибок нет)

**Замеры на узком вьюпорте (Chrome clamp до 485 px):**
- Фиксированный хедер со второй строкой навигации: **высота 110 px**
- Тач-таргеты: переключатель темы **36×36 px**, store-pill «Chrome/Firefox/Edge» — высота **26 px** (норма ≥ 44 px)
- `<meta name="theme-color">` — **отсутствует**
- Горизонтального переполнения на 485 px нет; проверить 320–360 px не удалось (Chrome не даёт окно уже 485 px)

---

## 3. Анализ дизайна по скиллам

### 3.1. Бренд и первый экран (`frontend-skill`)

| # | Находка | Доказательство |
|---|---|---|
| B1 | **Бренд отсутствует как знак.** «Логотип» — обычный текст-ссылка в навигации; ни марки, ни монограммы, ни фавикона-символа в шапке. | [top-nav.html](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L4-L6) |
| B2 | **В первом экране нет визуального якоря.** Hero — только текст + 2 CTA + строка «Also available for:» + строка доверия. Единственный «визуал» (CSS-градиентный мокап плеера) стоит на 2 экране ниже. | [home.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L10-L66), мокап на [L166-L216](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L166-L216) |
| B3 | **Pill soup в первом экране:** бейдж версии, 2 CTA, три verce-pill, строка доверия — пять конкурирующих элементов до первого содержательного блока. | [home.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L11-L65) |
| B4 | **Реальные изображения не используются.** В репозитории лежат 5 настоящих скриншотов (`banner/Screen 1-5.png`, `banner/new-popup.png`, `banner/new-popup-settings.png`), но сайт их не подключает вообще — только `social_poster.png` как `og:image`. Изображений `alt` на странице нет, потому что нет и изображений. | `banner/*.png` vs. grep по `docs/` |
| B5 | **Лучший актив похоронен.** Живое интерактивное демо (реальный popup расширения в iframe) — сильнейшая часть страницы, но оно идёт **третьим** блоком, после hero и таблицы сравнения. | [home.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L144-L262) |

### 3.2. «Шаблонные тэллы» (`frontend-design`)

Скилл прямо перечисляет приёмы, которые выдают сгенерированную страницу. Здесь воспроизводятся три из них:

| # | Находка | Доказательство |
|---|---|---|
| T1 | **Акцент одним словом в заголовке** — назван «самым частым тэллом». В `<h1>` выделено ровно одно словосочетание цветом. | [home.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L16-L18) |
| T2 | **ALL-CAPS eyebrow над каждым заголовком — 5 раз подряд.** Именно этот приём назван «template chrome … whatever the subject». | [home.html L71](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L71), [L146](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L146), [L268](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L268), [L376](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L376), [L447](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L447) |
| T3 | **«SaaS-card kit» в двух сетках:** секции Features (6 карточек) и Community (3 карточки) — ряды идентичных карточек с одинаковой 1px-рамкой `border-outline-variant/15`, одинаковым `rounded-xl` и одинаковой тенью, без различия иерархии. (Блок сравнения — исключение: там «рекомендуемый» вариант выделен `border-2 border-primary/30`.) | [home.html L278-L320](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L278-L320) (6 карточек), [L461-L513](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L461-L513) (3 карточки) |
| T4 | **Иконки-эмодзи вместо SVG:** `✕`, `✓`, `⚠️`, `⚡` как часть разметки. | [home.html L86](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L86), [L107](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L107), [L137](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L137) |
| T5 | **Ритм секций монотонен:** 6 раз повторяется схема «центрированный заголовок + центрированный подзаголовок + сетка блоков». Скилл: «Sections that repeat the same mood statement». | все секции [home.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html) |
| T6 | **Motion отсутствует как осмысленный приём.** Есть только hover-переходы, два `animate-pulse` и одна пульсация подсказки; нет ни одного оркестрованного появления/скролл-эффекта. Отсутствие «fade-and-slide-up на каждой секции» — плюс; отсутствие «одного запоминающегося момента» — минус. | [home.html L160](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L160), [L183](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L183), `tailwind-input.css:450-463` |

> **Важно (не трогать):** нумерованные маркеры 1/2/3 в блоке сравнения — [home.html L93-L103](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L93-L103) — здесь это **оправдано**, потому что содержимое действительно является последовательностью шагов. Скилл допускает нумерацию именно в таких случаях.

### 3.3. Типографика (`frontend-design`)

| # | Находка | Доказательство |
|---|---|---|
| Y1 | **Только Inter** — «дефолтная» гарнитура, которую скилл просит не брать по умолчанию. Нет дисплейного/акцидентного лица, которое несло бы характер. | [tailwind-input.css L132-L138](file:///d:/WebDev/Watch-Later-button/docs/assets/css/tailwind-input.css#L132-L138) |
| Y2 | **Нет единой шкалы заголовков в разметке.** Заголовки H2 задаются inline-строками утилит и расходятся: `text-3xl sm:text-4xl` / `text-3xl` / `text-2xl md:text-3xl` / `text-3xl md:text-4xl`. | [home.html L72](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L72), [L147](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L147), [L269](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L269), [L377](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L377); сравните с [post.html L13](file:///d:/WebDev/Watch-Later-button/docs/_layouts/post.html#L13) |
| Y3 | Классы шкалы объявлены (`headline-lg`, `title-lg`, `label-md`), но **`title-lg` и `label-md` не используются нигде** — мёртвый код токенов. | `tailwind-input.css:166-177` vs. grep по `_layouts/_includes` |
| Y4 | `text-wrap: balance` на h1–h3 сделан правильно; `text-wrap: pretty` для `post-content` — правильно. | `tailwind-input.css:126-130`, [L524-L526](file:///d:/WebDev/Watch-Later-button/docs/assets/css/tailwind-input.css#L524-L526) |

### 3.4. Цвет и токены (`tailwind-design-system`, `ui-ux-pro-max` #6)

| # | Находка | Доказательство |
|---|---|---|
| C1 | **Нет единого accent-токена — минимум пять разных красных** в одном продукте: `--wl-primary: #ff0033`, `.btn-primary-yt: #e6002e` (+ hover `#cc0029`), `--wl-link-color` light `#c20029` / dark `#ff7085`, `demo-hint-badge: #e6002e`, плюс Tailwind `red-500` / `red-600` / `red-700` в разметке. | `tailwind-input.css:68,85,103,240,246,461`; [home.html L86](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L86), [L160](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L160), [L174](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L174); [updates.md L37](file:///d:/WebDev/Watch-Later-button/docs/updates.md#L37) |
| C2 | **Два источника истины для `primary`.** В конфиге `primary` = `var(--wl-primary, oklch(...))` с fallback, но CTA-кнопка хардкодит hex и не использует токен. | [tailwind.config.js L26](file:///d:/WebDev/Watch-Later-button/docs/tailwind.config.js#L26) vs. [tailwind-input.css L239-L249](file:///d:/WebDev/Watch-Later-button/docs/assets/css/tailwind-input.css#L239-L249) |
| C3 | **Семантические токены сделаны хорошо** (`surface-container-*`, `on-surface-variant`, `outline-variant`) — это ближе к продвинутой модели, чем у большинства лендингов. Это база, которую стоит сохранить. | [tailwind.config.js L14-L28](file:///d:/WebDev/Watch-Later-button/docs/tailwind.config.js#L14-L28), `tailwind-input.css:73-104` |
| C4 | **Отсутствуют токены** для: radius (`rounded-xl/2xl/3xl/full` разбросаны по разметке), shadow, motion (разные `cubic-bezier` и длительности), z-index (`z-20/30/50`), focus-ring. | `tailwind.config.js`, grep по классам |

### 3.5. Компоненты и консистентность (`ui-ux-pro-max`, `tailwind-design-system`)

| # | Находка | Доказательство |
|---|---|---|
| K1 | **Focus-ring продублирован строкой утилит десятки раз** (`focus-visible:ring-2 focus-visible:ring-primary focus:outline-none`, местами ещё и `focus-visible:ring-offset-2`) вместо одного класса-компонента. Два варианта набора утилит расходятся между собой. | [home.html L44](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L44) (без offset) vs [top-nav.html L5](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L5) (с offset) |
| K2 | **`transition: all`** — явный анти-паттерн (правило «never transition: all, list properties explicitly»). Встречается дважды по коду. | `tailwind-input.css:242`, [L481](file:///d:/WebDev/Watch-Later-button/docs/assets/css/tailwind-input.css#L481) |
| K3 | **Тач-таргеты меньше 44×44 px:** переключатель темы `w-9 h-9` = **36×36** (замерено), store-pill = **высота 26 px** (замерено). | [top-nav.html L32-L37](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L32-L37), [home.html L43-L57](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L43-L57) |
| K4 | **Тяжёлый фиксированный хедер: 110 px** на узком экране (две строки навигации). Съедает ~14 % первого экрана телефона. | замерено; [top-nav.html L40-L63](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L40-L63) |
| K5 | **Риск переполнения мобильной навигации** на 320–360 px: вторая строка — 4 ссылки в `justify-between` без `truncate`/`flex-wrap`. На 485 px переполнения нет, но экстремально узкие экраны не проверены (Chrome clamp). **Требует проверки на 320 px.** | [top-nav.html L40-L63](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L40-L63) |
| K6 | **Дублирование разметки навигации** (home-anchors и pages-ветки продублированы для desktop и mobile) — риск расхождения при правках. | [top-nav.html L7-L30](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L7-L30) vs [L40-L63](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L40-L63) |
| K7 | **Тяжёлые произвольные варианты в шаблонах** — длинные строки `[&>h2]:border-l-4 ...` и `bg-[color:color-mix(...)]`: работают, но нечитаемы и не переиспользуемы. | [post.html L16-L19](file:///d:/WebDev/Watch-Later-button/docs/_layouts/post.html#L16-L19), [updates.md L28](file:///d:/WebDev/Watch-Later-button/docs/updates.md#L28) |
| K8 | **Двойной файл шаблонов `page.html` и `post.html` почти идентичны** — кандидаты на общий include. | [page.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/page.html) vs [post.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/post.html) |

### 3.6. Соответствие Web Interface Guidelines (`web-design-guidelines`)

Прогон по актуальному списку правил (fetched из `vercel-labs/web-interface-guidelines`):

**Пройдено (подтверждено Lighthouse 100 и чтением кода):** `aria-label` у icon-only кнопок, `aria-hidden` у декоративных иконок, skip-link, `aria-live="polite"` на тосте, корректные `focus-visible`, `scroll-padding-top` для якорей, `prefers-reduced-motion` (глобальный), `<a>` для навигации, `details/summary` для FAQ, явные `width`/`height` у единственного `<img>`, `color-scheme`, `font-display: swap`, preload критичных шрифтов.

| # | Находка | Правило | Доказательство |
|---|---|---|---|
| W1 | Нет `<meta name="theme-color">` (замерено: отсутствует) | Dark Mode & Theming | [head.html](file:///d:/WebDev/Watch-Later-button/docs/_includes/head.html) |
| W2 | `transition: all` ×2 | Animation | `tailwind-input.css:242, 481` |
| W3 | Тач-таргеты 36 px и 26 px | Touch & Interaction | замерено |
| W4 | Формат даты захардкожен (`"%B %d, %Y"`) → всегда английский месяц, притом что продукт локализован на 26 языков | Locale & i18n | [post.html L15](file:///d:/WebDev/Watch-Later-button/docs/_layouts/post.html#L15), [updates.md L45](file:///d:/WebDev/Watch-Later-button/docs/updates.md#L45) |
| W5 | Нет `translate="no"` для бренд-нейма «Watch Later Button» (может быть искажён автопереводом) | Locale & i18n | [top-nav.html L5](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L5) |
| W6 | Нет `<link rel="preconnect">` (не требуется — нет внешних доменов; зафиксировано как «ок») | Performance | — |

### 3.7. Контент и копирайтинг (`frontend-skill`, `frontend-design`)

| # | Находка | Доказательство |
|---|---|---|
| S1 | **Тройной дисклеймер обесценивает демо:** «Demo only», «Local simulation», «Settings reset on reload… preview controls only». Вместо демонстрации силы продукта — три оговорки. | [home.html L163](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L163), [L184](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L184), [L257-L259](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L257-L259) |
| S2 | **Фейковые данные читаются как заглушка:** «How to build modern web extensions in 2026», «Tech Explorers • 420K views». | [home.html L168](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L168), [L178-L179](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L178-L179) |
| S3 | **Технический жаргон в сабгеде hero:** «from the action row below the player» — непонятно новому пользователю. | [home.html L20-L22](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L20-L22) |
| S4 | **Иконка не соответствует смыслу:** «2,000+ Active Users» помечено иконкой `accessibility_new` (человечек-доступность). | [home.html L357](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L357) |
| S5 | Дублирование месседжа между секциями (приватность/бесплатность повторяется в hero, фичах, trust-метриках, FAQ). | [home.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html) |

### 3.8. Производительность (`web-design-guidelines`, `ui-ux-pro-max` #3)

Перф прекрасна; единственная реальная находка — шрифты:

- **5 начертаний Inter = 122.6 КБ = 87 % всего веса страницы.** Preload стоит только на 400 и 600 ([custom-head.html L18-L19](file:///d:/WebDev/Watch-Later-button/docs/_includes/custom-head.html#L18-L19)), тогда как **LCP-заголовок отрисован весом 800** (`font-extrabold`) — то есть именно критичный шрифт не прелоадится, а 3 некритичных качаются.
- Ink: 8 инлайн-скриптов — приемлемо, но это то, что стоит консолидировать при следующем рефакторинге.

---

## 4. План улучшений

Приоритеты: **P0** — идентичность и первый экран, **P1** — консистентность системы, **P2** — аккуратная оптимизация.

### P0 — Идентичность и первый экран

#### P0-1. Подключить реальный визуал продукта
- **Почему:** сейчас на странице нет ни одного реального изображения, хотя в репозитории лежат 5 готовых скриншотов. Правило `frontend-skill`: «The first viewport needs a real visual anchor».
- **Что:** перенести/скопировать нужные файлы из `banner/` (`Screen 1-5.png`, `new-popup.png`, `new-popup-settings.png`) в `docs/assets/` (например `docs/assets/product/`), конвертировать в WebP, задать явные `width`/`height`, ниже сгиба — `loading="lazy"`.
- **Где:** новый каталог `docs/assets/product/`; использование — [home.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L10-L66).
- **Осторожно:** не ставить тяжёлый PNG в первый экран как есть — сначала WebP + заданные размеры (иначе потеряем CLS 0.00).

#### P0-2. Дать бренду знак
- **Почему:** «Is the brand or product unmistakable in the first screen?» — сейчас бренд = текстовая ссылка.
- **Что:** добавить компактную SVG-марку (например, стилизованный «плейсхолдер в закладке» или одиночная `+`-иконка из `src/assets/app-icons/plus-icon.svg`) в шапку и как favicon.
- **Где:** [top-nav.html L4-L6](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L4-L6), [custom-head.html L1](file:///d:/WebDev/Watch-Later-button/docs/_includes/custom-head.html#L1).

#### P0-3. Поднять интерактивное демо выше hero-блока сравнения
- **Почему:** живое демо — уникальный актив, но оно третье. Сначала должен быть показан продукт, потом объяснение «почему это лучше».
- **Что:** поменять порядок секций: Hero → Demo (`#demo`) → Speed comparison (`#how-it-works`). Сохранить работоспособность якорной навигации (`#how-it-works` из hero-CTA).
- **Где:** [home.html L68-L262](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L68-L262).

#### P0-4. Один accent-токен вместо пяти красных
- **Почему:** `ui-ux-pro-max` #6 «Raw hex in components»; нет единой точки правки цвета.
- **Что:** ввести `--wl-accent` (одно значение + `-hover` + `-muted`), перевести на него `.btn-primary-yt`, `#wl-primary`, `--wl-link`, `demo-hint-badge`, бейджи обновлений. Убрать Tailwind `red-500/700` из разметки в пользу токена.
- **Где:** `tailwind-input.css:65-104, 239-249, 462`; [tailwind.config.js L26](file:///d:/WebDev/Watch-Later-button/docs/tailwind.config.js#L26); [updates.md L25-L29](file:///d:/WebDev/Watch-Later-button/docs/updates.md#L25-L29).

#### P0-5. Снять «тэллы» T1, T2, T4
- **Почему:** прямо перечислены как признаки шаблонности.
- **Что:**
  - T1: убрать цветной акцент одного слова в `<h1>` — сделать выразительным сам заголовок целиком (крупнее/плотнее), а не одно слово цветом.
  - T2: заменить 5 ALL-CAPS eyebrow либо на короткие предложения в регистре sentence case, либо превратить в смысловые маркеры секций (нумерация — только если это реальная последовательность). Кандидат на удаление: eyebrow в секции FAQ и Community — там они не несут информации.
  - T4: заменить эмодзи `✕ ✓ ⚠️ ⚡` на SVG. Иконки `bolt`/`verified`/`star*` уже есть в `_data/ui_icons.json`; потребуется добавить `close` и `warning`.
- **Где:** [home.html L16-L18](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L16-L18), eyebrow на L71/146/268/376/447, эмодзи на L86/107/137; `_data/ui_icons.json`.

#### P0-6. Убрать обесценивающие дисклеймеры демо
- **Почему:** `frontend-design`: «Errors don't apologize, and they are never vague about what happened» — не извиняться заранее и не обесценивать то, что показываешь.
- **Что:** оставить **один** корректный микро-дисклеймер вместо трёх; заменить фейковые метаданные видео на нейтральные без «420K views» (или на реальный скриншот из P0-1).
- **Где:** [home.html L163, L168, L178-L179, L184, L257-L259](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L257-L259).

### P1 — Консистентность системы

#### P1-1. Единая шкала типографики
- Ввести классы `.display-lg`, `.headline-lg` (есть), `.headline-md`, `.title-lg` (есть, но не используется), `.body-lg`, `.label-md` в `@layer components`.
- Переписать все H2/H3 в `home.html`, `post.html`, `page.html` на эти классы вместо inline-утилит (устраняет Y2 и Y3).
- **Где:** [tailwind-input.css L140-L177](file:///d:/WebDev/Watch-Later-button/docs/assets/css/tailwind-input.css#L140-L177).

#### P1-2. Токены для radius / shadow / motion / z-index
- Добавить в `theme.extend` и/или CSS-переменные: `--radius-*`, `--shadow-*`, `--duration-*`, `--ease-*`, шкалу `z-index`.
- **Где:** [tailwind.config.js](file:///d:/WebDev/Watch-Later-button/docs/tailwind.config.js), `tailwind-input.css`.

#### P1-3. Один класс для focus-ring
- Заменить десятки повторов строки утилит на `.focus-ring` (или `@apply` в компонентном слое).
- **Где:** все `_layouts`/`_includes`.

#### P1-4. Убрать `transition: all`
- Две реализации (`transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1)` у `.btn-primary-yt` и `transition: all 0.2s ease` у `details.faq-item`) → явные свойства (`background-color, box-shadow, transform, border-color`).
- **Где:** `tailwind-input.css:242`, [L481](file:///d:/WebDev/Watch-Later-button/docs/assets/css/tailwind-input.css#L481).

#### P1-5. Тач-таргеты ≥ 44 px
- Переключатель темы: увеличить зону нажатия до 44×44 (можно визуально оставить иконку 36 px через padding).
- Store-pill в hero: увеличить вертикальный padding до ~10 px и/или убрать их из первого экрана (перекликается с P0-3/B3).
- **Где:** [top-nav.html L32-L37](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L32-L37), [home.html L43-L57](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L43-L57).

#### P1-6. `<meta name="theme-color">`
- Добавить два значения (light/dark) через `media="(prefers-color-scheme: …)"`.
- **Где:** [head.html](file:///d:/WebDev/Watch-Later-button/docs/_includes/head.html).

#### P1-7. Разгрузить карточные сетки
- Как минимум в одной из двух сеток (Features / Support) заменить одинаковые карточки на layout-структуру: колонки с разделителями или список с крупными иконками. Не переделывать всю страницу — точечно, чтобы снять эффект «SaaS-card kit».
- **Где:** [home.html L277-L325](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L277-L325).

#### P1-8. Дедуплицировать навигацию и шаблоны
- Вынести генерацию ссылок навигации в отдельный include, вызываемый с параметром `variant` (desktop/mobile).
- Слить общий набор классов `post-content` из `page.html`/`post.html` в один include.
- **Где:** [top-nav.html](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html), [page.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/page.html), [post.html](file:///d:/WebDev/Watch-Later-button/docs/_layouts/post.html).

#### P1-9. Исправить семантику иконки и i18n-мелочи
- «2,000+ Active Users» → иконка людей/группы, а не `accessibility_new`.
- Добавить `translate="no"` к бренд-нейму.
- **Где:** [home.html L357](file:///d:/WebDev/Watch-Later-button/docs/_layouts/home.html#L357), [top-nav.html L5](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L5).

### P2 — Оптимизация (аккуратно)

#### P2-1. Шрифты: 5 весов → 3 (−~50 КБ)
- Оставить 400 / 600 / 800 (проверить, что 500 и 700 действительно не нужны: `font-medium` = 500 и `font-bold` = 700 сейчас используются в разметке — либо заменить их на 400/600/800, либо оставить 4 веса).
- Заменить preload: вместо 600 прелоадить **800** (вес LCP-заголовка) — либо подключить вариативный Inter и грузить один файл.
- **Где:** `tailwind-input.css:6-49`, [custom-head.html L18-L19](file:///d:/WebDev/Watch-Later-button/docs/_includes/custom-head.html#L18-L19).

#### P2-2. Проверить и починить узкий мобильный вьюпорт (320–360 px)
- Проверить K5 на реальном устройстве/эмуляции; при переполнении — уменьшить число ссылок во второй строке, добавить `truncate`/`flex-wrap` или заменить вторую строку на компактный «More»-паттерн.
- **Где:** [top-nav.html L40-L63](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html#L40-L63).

#### P2-3. Снизить высоту фиксированного хедера
- 110 px → цель ≤ 72 px на мобильном (объединить две строки, скрыть часть ссылок), соответственно уменьшить `pt-28` и `scroll-padding-top: 8rem`.
- **Где:** [top-nav.html](file:///d:/WebDev/Watch-Later-button/docs/_includes/top-nav.html), [default.html L19](file:///d:/WebDev/Watch-Later-button/docs/_layouts/default.html#L19), `tailwind-input.css:53`.

#### P2-4. Убрать мёртвые/дублирующие токены
- Убрать fallback `oklch(0.58 0.22 27)` у `primary` (C2) либо наоборот — оставить его единственным источником; убрать неиспользуемые `title-lg`/`label-md` **или** начать применять их (предпочтительно — см. P1-1).
- **Где:** [tailwind.config.js L26](file:///d:/WebDev/Watch-Later-button/docs/tailwind.config.js#L26).

---

## 5. Что НЕ следует делать

1. **Не мигрировать на Tailwind v4 сейчас.** Скилл `tailwind-design-system` описывает v4 (`@theme`, CSS-first), но проект на v3.4.17, работает отлично и собирается в 9.4 КБ CSS. Миграция = риск без пользовательской выгоды. Черпать из v4-подхода стоит только идею токенов (P1-2).
2. **Не добавлять тяжёлые анимационные библиотеки.** Текущая перф (LCP 290 ms, CLS 0.00) — конкурентное преимущество; одна оркестрованная анимация на CSS достаточна.
3. **Не менять SEO-разметку** (JSON-LD Organization/Person/SoftwareApplication/FAQPage/BreadcrumbList в [custom-head.html](file:///d:/WebDev/Watch-Later-button/docs/_includes/custom-head.html#L75-L313)) — это то, что даёт SEO 100.
4. **Не переписывать интерактивное демо и `popup-demo` iframe** — оно работает, a11y 100, консоль чистая. Меняется только его **позиция** (P0-3) и **сопроводительный текст** (P0-6).
5. **Не трогать нумерованные шаги 1/2/3** в блоке сравнения — они оправданы содержанием.

---

## 6. Проверка результата (Verification)

После каждого этапа:

1. **Сборка:** `cd docs` → `npm run build` (Tailwind + Jekyll). Сборка должна проходить без предупреждений.
2. **Регрессионные проверки проекта:** из корня репозитория — `npm run test:docs` ([check-docs-puppeteer.cjs](file:///d:/WebDev/Watch-Later-button/tests/check-docs-puppeteer.cjs)).
3. **Lighthouse (desktop + mobile):** держать Accessibility / Best Practices / SEO = **100**. Любое падение — блокер.
4. **Performance trace:** LCP < 2.5 s, CLS < 0.1 (текущий бейзлайн: LCP 290 ms, CLS 0.00). После P2-1 вес шрифтов должен упасть с ~122 КБ.
5. **Визуальная проверка:** 320 / 360 / 768 / 1024 / 1440 px × light и dark; отдельно — узкий вьюпорт для P2-2.
6. **Ручная проверка:** переключатель темы сохраняет выбор после перезагрузки; дропдаун отзывов открывается и закрывается по Escape; демо-`iframe` не сломан после смены порядка секций; якорная навигация (`#how-it-works`, `#demo`, `#faq`) ведёт в правильные секции.
7. **Тёмная тема:** проверить все новые токены/иконки (особенно после P0-4 и P0-5) на контраст ≥ 4.5:1.

---

## 7. Сводная таблица находок

| ID | Находка | Скилл-источник | Приоритет | Статус |
|---|---|---|---|---|
| B1 | Нет бренд-знака | frontend-skill | P0 | подтверждено кодом |
| B2 | Нет визуального якоря в первом экране | frontend-skill | P0 | подтверждено кодом |
| B3 | Pill soup в hero | frontend-skill | P0 | подтверждено кодом |
| B4 | Реальные скриншоты не используются | frontend-skill | P0 | подтверждено grep |
| B5 | Демо спрятано в 3-й секции | frontend-skill | P0 | подтверждено кодом |
| T1 | Акцент одним словом в H1 | frontend-design | P0 | подтверждено кодом |
| T2 | ALL-CAPS eyebrow ×5 | frontend-design | P0 | подтверждено кодом |
| T3 | «SaaS-card kit» | frontend-design | P1 | подтверждено кодом |
| T4 | Эмодзи как иконки | frontend-design / ui-ux-pro-max #4 | P0 | подтверждено кодом |
| T5 | Монотонный ритм секций | frontend-design | P1 | подтверждено кодом |
| T6 | Нет осмысленного motion | frontend-design / frontend-skill | P2 | подтверждено кодом |
| Y1 | Только Inter | frontend-design | P2 | подтверждено кодом |
| Y2 | Нет единой шкалы заголовков | frontend-design | P1 | подтверждено кодом |
| Y3 | Неиспользуемые классы шкалы | frontend-design | P2 | подтверждено кодом |
| C1 | 5 разных красных | tailwind-design-system | P0 | подтверждено кодом |
| C2 | Два источника истины для primary | tailwind-design-system | P2 | подтверждено кодом |
| C3 | Хорошие семантические токены | tailwind-design-system | — | сохранить |
| C4 | Нет токенов radius/shadow/motion | tailwind-design-system | P1 | подтверждено кодом |
| K1 | Focus-ring продублирован 20+ раз | ui-ux-pro-max | P1 | подтверждено кодом |
| K2 | `transition: all` ×2 | ui-ux-pro-max #7 / WIG | P1 | подтверждено кодом |
| K3 | Тач-таргеты 36 px и 26 px | ui-ux-pro-max #2 / WIG | P1 | **измерено** |
| K4 | Хедер 110 px | ui-ux-pro-max #5 | P2 | **измерено** |
| K5 | Риск переполнения на 320 px | ui-ux-pro-max #5 | P2 | **требует проверки** |
| K6 | Дублирование навигации | — | P1 | подтверждено кодом |
| K7 | Тяжёлые произвольные варианты | tailwind-design-system | P1 | подтверждено кодом |
| K8 | Дублирование page/post | — | P1 | подтверждено кодом |
| W1 | Нет `<meta name="theme-color">` | web-design-guidelines | P1 | **измерено** |
| W4 | Захардкоженный формат даты | web-design-guidelines | P2 | подтверждено кодом |
| W5 | Нет `translate="no"` для бренда | web-design-guidelines | P2 | подтверждено кодом |
| S1 | Тройной дисклеймер демо | frontend-skill | P0 | подтверждено кодом |
| S2 | Фейковые метаданные видео | frontend-design | P0 | подтверждено кодом |
| S3 | Жаргон в сабгеде hero | frontend-design | P1 | подтверждено кодом |
| S4 | Иконка не по смыслу | ui-ux-pro-max #4 | P1 | подтверждено кодом |
| S5 | Дублирование месседжа | frontend-design | P1 | подтверждено кодом |
| P1 | 5 весов шрифта = 87 % веса страницы | web-design-guidelines / ui-ux-pro-max #3 | P2 | **измерено** |

---

## 8. Оговорки по методологии

- **`ui-ux-pro-max` не запускался через свой скрипт:** `python`/`py` на машине отсутствуют (exit code 9009), поэтому поиск по его базе не выполнялся. Вместо этого использованы: (а) прямой разбор `data/products.csv` (строка 17 — «Productivity Tool»), (б) правила из `references`-таблиц скилла, (в) ручная сверка с приоритетной таблицей категорий. Любые выводы этого скилла ниже — согласованные правила, а не результат его поисковика.
- **Live-аудит проводился по продакшену** `https://watchlater.alxple.com/`, а не по локальной сборке; предполагается соответствие текущему `main`.
- **Изображения я не видел** — модель не принимает image-вход, поэтому скриншоты снимались как артефакт, но визуальные выводы сделаны по коду и измерениям, а не по картинке. Пункты, требующие глаза человека, помечены «требует проверки».
- Chrome не позволяет окно уже 485 px, поэтому мобильные замеры сделаны на 485 px; истинное поведение на 320–360 px не подтверждено.
