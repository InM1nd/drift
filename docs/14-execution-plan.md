[← Индекс](00-index.md)

# 14 · Execution plan

## PHASE_0_EXECUTION_PLAN

### Baseline и защита дерева

Базовая проверка на 2026-07-24 зелёная:

```text
npx tsc --noEmit -p tsconfig.app.json
npm test                    # 10 files, 94 tests
npx oxlint src
npm run build               # PWA precache 3004.53 KiB
```

Следующие пользовательские изменения защищены. Их нельзя менять, откатывать, форматировать, перемещать или передавать агентам без явного нового разрешения:

| Путь | Состояние | Сводка |
|---|---|---|
| `docs/10-style-pixel.md` | unstaged | 3 additions / 5 deletions: shared map chrome и scrollable map frame |
| `src/components/pixel/PixelLayout.css` | unstaged | 100 additions / 51 deletions: map header/frame/route/SVG connections |
| `src/components/pixel/PixelMapLayout.tsx` | unstaged | 108 additions / 22 deletions: map interaction и route lines |
| `src/assets/pixel/map-frame.png` | staged deletion | пользовательское удаление |
| `src/assets/pixel/map-header.png` | staged deletion | пользовательское удаление |

### Реестр агентов

| Роль | Model / effort | Права | Назначение |
|---|---|---|---|
| `drift-lead` | gpt-5.6-sol / ultra | write | зависимости, приёмка, scope |
| `product-spec` | gpt-5.6-sol / high | write | product contract и решения |
| `mobile-ux` | gpt-5.6-sol / high | write | 390×844, touch, onboarding, a11y |
| `pixel-art-director` | gpt-5.6-sol / high | write | audit → asset brief → pixel assets |
| `presentation` | gpt-5.6-sol / high | write | реальные event hooks, motion, SFX, reduced motion |
| `core-systems` | gpt-5.6-sol / high | write | engine, XState, RNG, saves |
| `content-balance` | gpt-5.6-sol / high | write | content batches и balance lab |
| `qa-release` | gpt-5.6-sol / high | write | E2E, PWA, devices, release gate |
| `reviewer` | gpt-5.6-sol / high | read-only | независимая приёмка |
| `scout` | gpt-5.6-terra / medium | read-only | discovery и ownership |
| `docs-maintainer` | gpt-5.6-terra / medium | write | canonical docs после приёмки |

Максимум одновременно: три дочерних агента. Параллельно разрешены только discovery, review, asset inventory и независимые worktrees с непересекающимися ownership.

### Фазы и зависимости

```text
P0 product contract + protected paths
  → P1 mobile combat
  → P2 contextual onboarding
  → P3 balance lab
  → P4 events → normals → elites → boss variants
  → P5 presentation
  → P6 E2E/PWA/device release gate
  → P7 closed playtest / release candidate
```

| ID | Результат | Владелец | Зависит от |
|---|---|---|---|
| P0.1 | Product spec и execution plan | drift-lead + product-spec | — |
| P0.2 | Независимая review плана | reviewer | P0.1 |
| P1.1 | Battle viewport без forced scroll | mobile-ux | P0.2 |
| P2.1 | Persisted ordered onboarding state | core-systems | P1.1 |
| P2.2 | Skippable first-combat onboarding | mobile-ux | P2.1 |
| P2.3 | Route/reward contextual guidance | mobile-ux | P2.2 |
| P3.1 | Fixed-seed balance lab | core-systems + content-balance + qa-release | P2.3 |
| P4.1 | Data-driven events | content-balance | P3.1 |
| P4.2 | Normal enemies, elites, boss variants | content-balance + core-systems | P4.1 |
| P5.1 | Asset manifest и runtime presentation | pixel-art-director → presentation | P1.1, P2.1 |
| P6.1 | E2E, PWA, device, performance gates | qa-release | P2.1, P5.1 |
| P7.1 | Closed playtest и RC decision | drift-lead + reviewer | P3–P6 |

### Ownership matrix

| Файлы / зона | Единственный write owner | Запрещено |
|---|---|---|
| `CombatScreen.tsx`, `PixelCombatLayout.tsx`, `CombatScreen.css`, `docs/02-combat.md`, onboarding UI | mobile-ux | параллельные presentation/design edits до P1/P2 acceptance |
| `src/engine/**`, `src/state/**`, engine tests | core-systems | layout/art changes |
| `src/data/**`, `mapGenerator.ts`, content docs | content-balance | новые primitives без review |
| `src/assets/**`, visual asset manifest | pixel-art-director | runtime state wiring |
| animation/audio event hooks | presentation | combat formulas/RNG |
| E2E/tests/release docs | qa-release | broad production UI refactor |
| canonical docs after acceptance | docs-maintainer | behavior changes |
| protected map paths above | user only | any agent |

### Visual and HUD decisions

Pixel Trophy/Abyssal Cathedral remains the sole visual language: existing palette, 4px grid, 3px outline, stepped corners and DOM text/values. No replacement style or generic HUD assets are allowed.

Before any new asset production, `pixel-art-director` must publish an asset brief. First priority is not raster art: mobile first-frame hierarchy. After P1/P2 acceptance, the first production package is pixel intent glyphs, a target marker and onboarding beacon. Existing sprite canvases remain 64/96/160; numbers, meters, callouts, focus and targeting stay DOM/CSS/SVG. `presentation` consumes state deltas or typed events, never parsed Russian log strings; every feedback has a reduced-motion equivalent.

## Первый implementation task contract

### Task ID and title

**P1.1 — 390×844 battle viewport без forced page scroll**

### Owner

`mobile-ux`, gpt-5.6, high. До начала implementation `reviewer` принимает этот plan.

### Objective

На 390×844 игрок одновременно понимает intent/HP/Shield/Charge, выбирает карту, выбирает цель и завершает ход без page-level vertical scroll между сценой, рукой и End Turn. Контракт touch: первый тап выбирает карту и показывает её детали/валидные цели; повторный тап по выбранной карте или тап вне карты отменяет выбор; следующий тап по валидной цели разыгрывает карту. Это соответствует `docs/02-combat.md`; отдельный tap-to-inspect перед выбором не допускается.

### Owned files

- `src/components/CombatScreen.tsx`
- `src/components/pixel/PixelCombatLayout.tsx`
- `src/components/CombatScreen.css`
- `docs/02-combat.md` — узкая фиксация реализованного touch и mobile viewport contract в том же шаге
- узкие новые onboarding/UI test files только при необходимости

### Protected/excluded files

Все защищённые map paths выше. Не менять engine/state, `src/assets/**`, map files, content data, `docs/10-style-pixel.md` или global visual tokens без отдельного owner decision.

### Acceptance criteria

1. 390×844: End Turn полностью visible/reachable и рука usable без page-level scroll в четырёх состояниях: обычная полная рука, выбранная targeted-карта, раскрытые детали выбранной карты и босс с 160×160 sprite.
2. Нет horizontal overflow; safe-area сохранён.
3. Первый touch tap выбирает карту; повторный tap по ней или tap вне карты отменяет; tap по валидной цели подтверждает targeted card. Поведение и copy совпадают с `docs/02-combat.md`.
4. Desktop layout не регрессирует.
5. Tooltip/copy описывает реальное touch behavior; coarse-pointer browser proof покрывает select → cancel → target-confirm transitions.
6. Existing keyboard/focus и `prefers-reduced-motion` не ухудшены.

### Required validation

```text
npx tsc --noEmit -p tsconfig.app.json
npm test
npx oxlint src
npm run build
```

Плюс live browser: 390×844 и desktop, screenshot/DOM evidence, no console errors, no horizontal overflow; доказательство всех четырёх viewport states и coarse-pointer select → cancel → target-confirm transitions.

### Documentation impact

`docs/02-combat.md` обновляется в том же шаге, что и код, и принимается вместе с browser evidence; `docs/10-style-pixel.md` не менять, пока защищён пользователем.

### Stop conditions

Остановиться и передать core-systems, если layout fix требует изменения save schema, combat event protocol или engine logic. Остановиться и сообщить владельцу, если acceptance требует protected path.

## P3.1 implementation evidence

Кандидат P3.1 реализован 2026-07-24 без изменений balance values, data pools, engine primitives или UI. `runBalanceScenario()` использует настоящий `combatMachine`, фиксированный seed и существующие Threat-модификаторы. Шесть именованных сценариев дважды прогоняются в тесте и обязаны вернуть идентичную полную запись.

| Сценарий | Архетип | Threat | Итог | Ходы | HP игрока |
|---|---|---:|---|---:|---:|
| `corrosion-t0-seed-1103` | Коррозия | 0 | victory | 8 | 32 |
| `corrosion-plus-t2-seed-1109` | Коррозия+ | 2 | victory | 7 | 27 |
| `shield-t0-seed-2203` | Щит | 0 | victory | 16 | 46 |
| `shield-plus-t2-seed-2207` | Щит+ | 2 | victory | 6 | 61 |
| `overdrive-t0-seed-3301` | Форсаж | 0 | victory | 8 | 39 |
| `overdrive-plus-t2-seed-3313` | Форсаж+ | 2 | victory | 8 | 40 |

**Change log:** 2026-07-24 — создан initial fixed-seed baseline. Любое дальнейшее изменение seed/deck/policy или ожидаемого результата записывается здесь вместе с причиной и отдельно от balance claim.

Ограничение evidence: это scripted regression coverage. Оно подтверждает детерминизм и обнаруживает дрейф механик, но не подтверждает игровой win rate, качество драфта, оптимальность колод или удовольствие реального игрока.

## Definition of Done по фазам

- **P0:** product contract, protected paths, ownership, baseline и independent plan review зафиксированы.
- **P1:** P1.1 criteria и browser evidence приняты reviewer. Реализовано 2026-07-24: 390×844 scrollWidth/scrollHeight = 390/844, End Turn bottom = 768px, exact select → cancel → target-confirm подтверждён; protected map paths не менялись.
- **P2:** Complete 2026-07-24. Eight persisted nonblocking steps cover first combat, reward and route; skip/replay/reload and 390×844/desktop evidence are accepted. Effect Legend touch target is now 44×44; P6 E2E закрепляет reward confirm/skip и выбор допустимой ветки.
- **P3:** P3.1 candidate реализован: fixed seeds, named decks, шесть boss-сценариев, result log и change log существуют; scripted evidence не считается gameplay balance claim без внешних прогонов.
- **P4:** content additions проходят recipes, deterministic tests и balance scenarios; второй акт не начинается до стабильности акта 1.
- **P5:** asset brief предшествует asset creation; каждый feedback имеет real event source и reduced-motion fallback.
- **P6:** закрывается после critical E2E journey, PWA/device matrix, offline/install/resume, performance/contrast и quality gates; E2E обязан явно закрепить select → cancel → target-confirm, reward confirm/skip, valid route completion и real `idbStorage → persist.rehydrate()` migration of a legacy `drift-meta-v1` save without onboarding.
- **P7:** external playtest evidence проверено; reviewer даёт accepted / accepted-with-follow-up / blocked / rejected, но не самооценка implementer.

### P6.1 candidate evidence

На 2026-07-26 production build и шесть Chromium E2E зелёные: mobile combat 390×844 с select → cancel → target-confirm; reward confirm/skip с persisted deck result и реальным входом в допустимый shop; legacy `drift-meta-v1` migration; warm PWA reload offline; и полный R5 new run → combat → reward → rest → elite → boss → victory. R4 фиксирует snapshot S → uninterrupted End Turn A → restore/reload → End Turn B и требует полного равенства `activeCombatState`, включая RNG/hand/deck/status/intent.

PWA precache — 62 entries / 3144.62 KiB. Candidate Slow-4G (150 ms RTT, 1.6 Mbps down, 750 Kbps up, cold Chromium context без service worker) дал 1.16 с до interactive и 3.96 с до последнего resource response. Проверенные text contrast ratios pixel-темы: 7.95–16.48:1, `danger/bg` 5.05:1; hardcoded component color в `DevPanel.css` заменён существующим token. `npm audit --omit=dev` — 0 production vulnerabilities; 10 high findings полного audit находятся только в build-time цепочках Vite/Workbox, а предложенный audit downgrade не применён, потому что установленный `vite-plugin-pwa@1.3.0` является актуальной версией.

Локальный automation gate принят. Полный P6/RC остаётся blocked только на physical installed resume и real-device R9 evidence; P7 дополнительно требует внешний playtest.

### GitHub Pages deployment evidence

Публичная версия опубликована: <https://inm1nd.github.io/drift/>. Workflow `Deploy GitHub Pages` успешно завершился 2026-07-26 на main SHA `7d5761481d803a420707f7df8c20c2febc20395a` ([run 30221948188](https://github.com/InM1nd/drift/actions/runs/30221948188)); до upload `dist` он выполнил Linux `npm ci`, typecheck, unit tests, lint и Pages build с `VITE_BASE_PATH=/drift/`. Чистая committed-сборка содержит 64 precache entries / 3243.28 KiB и остаётся в бюджете ≤3.5 MB; отличие от локальных 62 / 3144.62 KiB объясняется двумя защищёнными map PNG, staged deletion которых не включался без отдельного разрешения владельца.

Remote smoke 2026-07-27 на Chromium, 390×844: HTTPS entrypoint 200; русский CTA «НОВОЕ ПОГРУЖЕНИЕ» виден; manifest `start_url` и `scope` равны `/drift/`; все три PWA-иконки ответили 200; service worker контролирует страницу со scope `https://inm1nd.github.io/drift/`; offline reload снова показал CTA; console errors — 0. Это закрывает hosted PWA smoke, но не заменяет R9: нужны физическая установка, cold start и force-close resume на реальных iOS и Android устройствах.

### P7 / R9 external evidence gate

Локальная автоматизация не заменяет физическую установку PWA и наблюдение реальных игроков. RC-решение требует следующих артефактов:

| Evidence | Owner | Обязательный артефакт | Exit |
|---|---|---|---|
| R9 iOS | qa-release + device holder | модель/OS/browser, build hash, install, offline cold start, force-close resume, видео/скриншоты и outcome | pass / fail |
| R9 Android | qa-release + device holder | модель/OS/browser, build hash, install, offline cold start, force-close resume, видео/скриншоты и outcome | pass / fail |
| P7 usability | drift-lead + playtest owner | анонимизированные сессии, task/debrief sheet, итоги метрик из docs/13 | hypotheses evaluated |
| P7 balance/retention | content-balance + drift-lead | seed/outcome/run records и причины начать или не начать второй заход | hypotheses evaluated |
| Scope freeze | product owner | шесть решений docs/13 плюс target devices и согласованный Slow-4G профиль | decisions recorded |
| RC verdict | reviewer | ссылки на все evidence выше и локальный P6 результат | accepted / follow-up / blocked / rejected |

### P7 closed-playtest protocol

Использовать один лист на анонимизированную сессию; до старта получить согласие на запись наблюдений/экрана. `session_id` — случайный идентификатор без имени, email, аккаунта или иных персональных данных.

```text
session_id:
consent: yes / no
date_time_start (ISO 8601):
device: model / OS / browser / viewport
build: hash / URL
run: Threat / seed / run number
```

Наблюдатель не подсказывает и не объясняет механику. Записать начало/конец каждого задания в ISO 8601, исход (`done` / `failed` / `abandoned`) и дословную причину остановки.

| # | Задание без подсказки | Наблюдаемый результат |
|---:|---|---|
| 1 | Начать новый Threat 0 забег и пройти первый бой. | исход боя; понимает ли intent/Заряд/Щит без помощи |
| 2 | Разыграть targeted Протокол и отменить выбор до розыгрыша. | select → cancel → target-confirm либо причина сбоя |
| 3 | Получить награду и самостоятельно выбрать или пропустить её. | выбор/skip и время |
| 4 | Выбрать следующий маршрут. | выбранный узел и сформулированная причина |
| 5 | Продолжить до конца забега или добровольной остановки. | victory/loss/stop, duration, seed |
| 6 | После завершения решить, начинать ли второй заход. | started / not started и причина |

Собирать только метрики из `docs/13`: `run_duration = date_time_end − date_time_start` (цель медианы 25–40 мин); `onboarding_duration` (≤5 мин); Threat 0 win rate первого забега (25–40%) и забегов 3–5 (45–60%); долю объяснимых поражений (≥80%); second-run started (≥50%) и конкретную причину вернуться (≥70%). Не считать отсутствующие/прерванные данные успехом.

Короткий debrief, дословно:

```text
Что, по-вашему, собирался сделать враг (intent)?
Что делают Заряд и Щит?
Если проиграли: какое решение или риск привели к поражению?
Начнёте второй заход сейчас? Почему / почему нет?
```

Для каждого физического устройства отдельно выполнить и записать `pass/fail`, timestamp и evidence link: install PWA → offline cold start → начать/продвинуть забег → force-close браузер/PWA → запустить снова offline → проверить resume. Поля обязательны для iOS и Android: модель, OS, browser, build hash, session_id, install outcome, offline start outcome, force-close resume outcome, видео/скриншот.

| RC aggregation row | Значение |
|---|---|
| sessions / consented |  |
| Threat 0 first-run: n / wins / win rate / median duration / median onboarding |  |
| Threat 0 runs 3–5: n / wins / win rate |  |
| losses: n / explainable / rate |  |
| second-run: eligible / started / rate / concrete return reasons |  |
| iOS install / offline cold start / force-close resume |  |
| Android install / offline cold start / force-close resume |  |
| build hashes, excluded/incomplete sessions, evidence links |  |

---

Reviewer P0.2 accepted after amendments 1–6 on 2026-07-24; следующее действие — только P1.1.

## P4.2 normal-enemy batch evidence

Data-only кандидат расширяет `ENEMIES` с 3 до release floor в 8 ролей: `signal-jammer`, `pressure-loader`, `corrosion-cutter`, `telemetry-harvester`, `failsafe-brute`. Использованы только существующие `cycle`, `damage`, `block`, `applyStatus`, `damageWithStatus` и `damagePerCardPlayed`; engine primitives и генератор карты не менялись. Focused tests фиксируют полный цикл каждого врага, глобальную уникальность content id и достижимость всех восьми ролей seeded-выбором компартмента.

**Visual handoff:** `pixel-art-director` нужен отдельный пакет из пяти 64×64 actor sprites с теми же id; до него `EnemySprite` корректно оставляет пустой декоративный слой, а имя, HP и intent остаются DOM-контрактом боя.

**Presentation handoff:** новые действия уже покрыты существующими intent glyphs и resolver events. Новые event hooks не нужны; при P5 проверить различимость self-target intent у `pressure-loader`/`failsafe-brute`, динамический прогноз `telemetry-harvester` и reduced-motion feedback для комбинированного удара `corrosion-cutter`.

## P4.2 elite/boss batch evidence

Data-only кандидат расширяет `ELITE_ENEMIES` с 1 до 3 ролей (`corrosion-choir`, `overdrive-bailiff`) и `BOSS_ENEMIES` с 1 до 2 конфигураций (`null-choir-core`). Использованы только существующие `cycle`/`phase`, `damage`, `block`, `applyStatus` и `damageWithStatus`; engine primitives, save shape и структура карты не менялись.

`makeNode` выбирает элиту и босса непосредственно из canonical arrays через тот же сохранённый seeded RNG, который уже выбирает рядового врага. Fixed-seed тесты фиксируют детерминизм/связность карты и достижимость всех 3/2 вариантов; content tests — глобальную уникальность id и валидность полных циклов. Шесть прежних `core-guardian` balance scenarios остаются отдельным regression baseline и не превращаются в claim о балансе нового босса без внешнего playtest.

**Visual handoff:** P5 нужен пакет из двух 96×96 elite actors и одного 160×160 двухфазного boss actor с gameplay id из `docs/04`; до него UI сохраняет имя, HP и открытый intent через DOM fallback.
