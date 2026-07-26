[← Индекс](00-index.md)

# 13 · Polished v1 — product spec

## Обещание игроку

**dRift** — portrait-first single-player roguelike-deckbuilder для browser/PWA. За 25–40 минут игрок читает intent врагов, собирает работающую синергию Протоколов и выигрывает благодаря понятным тактическим решениям; прерванный забег продолжается из того же состояния.

Polished v1 — один законченный акт, понятный первый забег, мобильный бой без вынужденной прокрутки, воспроизводимый баланс-процесс и достаточно вариантов, чтобы захотеть немедленно начать второй заход.

## Рабочий игрок и гипотезы

Рабочая аудитория: игрок, которому интересны Slay the Spire-подобные deckbuilder’ы или пошаговая тактика, но который не обязан знать их терминологию. Он принимает поражение, если понимает его причину, и предпочитает компактный забег длинной кампании.

Это гипотеза до внешнего плейтеста. Более casual-аудитория потребует мягче первый забег, больше объяснений и иной целевой win rate.

| Гипотеза | Цель до закрытого теста |
|---|---|
| Длительность первого захода | медиана 25–40 минут; onboarding добавляет не более 5 минут |
| Threat 0, первый забег | 25–40% побед |
| Threat 0, заходы 3–5 | 45–60% побед |
| Объяснимое поражение | ≥80% игроков могут назвать решение или риск, приведшие к нему |
| Повторный заход | ≥50% начинают второй заход; ≥70% называют конкретную причину вернуться |

Эти числа — критерии плейтеста, а не повод автоматически менять баланс. Сначала проверяются onboarding, читаемость intent, seed и UI.

## Первый заход и первая победа

Игрок без внешней помощи понимает intent, Заряд, Щит, inspect/select/cancel карты, цель, статусы, награду и ценность маршрута. Onboarding состоит из восьми коротких контекстных шагов — шести боевых, выбора/пропуска награды и выбора маршрута; он доступен к пропуску одним действием и не блокирует resume.

Первая победа означает: «Я понял врагов, собрал работающий билд и подготовился к фазе босса». Игрок должен суметь назвать синергию колоды, одно маршрутное и одно боевое решение, повлиявшее на результат.

Второй заход мотивируют другой архетип/гибрид, другой маршрут и encounter composition, а после победы — Уровень угрозы.

## Release floor

| Область | Минимум polished v1 |
|---|---|
| Акты и классы | 1 класс, 1 законченный акт |
| Билды | 4 существующих архетипа; 3 имеют по два записанных boss clear |
| Контент | 30 базовых Протоколов, ≥8 событий, ≥8 рядовых боевых ролей, ≥3 элиты, ≥2 конфигурации босса |
| First-run UX | 390×844-first combat и skippable contextual onboarding |
| Presentation | реальный feedback для play/target/hit/shield/death/reward/boss phase/turn; reduced motion |
| Надёжность | deterministic RNG, mid-combat save/restore, E2E critical journey |
| Платформа | web/PWA, portrait-first mobile, desktop support |

## Release gates

| ID | Жёсткий критерий |
|---|---|
| R1 | На 390×844 core turn проходит без page-level vertical scroll; End Turn виден; нет horizontal overflow |
| R2 | ≥80% внешних тестировщиков завершают первый бой и объясняют intent/Заряд/Щит |
| R3 | Touch-copy соответствует inspect/select/cancel/target; критические targets практично ≥44×44 |
| R4 | reload/PWA resume восстанавливает hand/deck/status/intent/RNG без расхождения следующего исхода |
| R5 | E2E покрывает new run → combat → reward → shop/rest → elite → boss → run end и onboarding skip/resume |
| R6 | Контентный floor достигнут через существующие примитивы либо с одобренным обоснованием нового |
| R7 | Все required feedback-состояния реально запускаются, а не существуют только в CSS |
| R8 | reduced motion и first-gesture audio имеют доступные fallback-состояния |
| R9 | install, offline start и resume проверены на реальных iOS и Android либо gap явно блокирует релиз |
| R10 | Нет открытых crash/data-loss/blocked-run дефектов и console errors в release journeys |
| R11 | `tsc`, Vitest, oxlint, production build и применимые E2E зелёные |

Бюджет производительности: precache ≤3.5 MB без отдельного решения о росте; cold interactive ≤5 с на согласованном Slow-4G профиле; installed resume ≤2 с на целевых устройствах.

### P6 automation evidence

Локальный production-preview Chromium на 2026-07-26 закрепляет 390×844 combat/touch, 44×44 Effect Legend, оба пути награды (confirm/skip) с реальным входом в допустимый узел, полный R5 до победного Run End, миграцию legacy `drift-meta-v1` через настоящий IndexedDB и reload прогретой PWA-оболочки offline без console errors. R4 проверяет полный `activeCombatState`: один и тот же snapshot даёт byte-for-byte одинаковый следующий End Turn до и после reload, включая RNG/hand/deck/status/intent. Шесть Chromium E2E зелёные. Precache с локальными шрифтами — 3144.62 KiB, в пределах бюджета.

Candidate Slow-4G профиль (150 ms RTT, 1.6 Mbps download, 750 Kbps upload, cold context, service worker blocked) показал interactive 1.16 с и последний ответ ресурса 3.96 с. Основные текстовые пары pixel-темы имеют contrast 7.95–16.48:1; `--danger` на `--bg` — 5.05:1. Это локальный automation gate, не закрытие релиза: installed resume ≤2 с и реальные iOS/Android install/offline/resume из R9 остаются обязательными.

## Отложено

Второй акт, второй класс, новый `Effect.kind` ради единичной карты, native store wrapper, accounts/cloud saves, leaderboards/daily seeds, дополнительная meta-progression, landscape-first UI, drag-and-drop, полноценный OST, monetization и локализации не входят в polished v1.

## Решения владельца до scope freeze

1. Подтвердить рабочую аудиторию или выбрать более casual-направление.
2. Выбрать release channel: закрытый web/PWA тест, публичный бесплатный или коммерческий релиз.
3. Подтвердить отсутствие monetization в v1.
4. Выбрать язык первого публичного релиза.
5. Подтвердить, что второй акт остаётся deferred.
6. Подтвердить content floor как release minimum; всё выше — stretch.

---

Источник механик и контента: [02–12](00-index.md). Исполнение: [14 · Execution plan →](14-execution-plan.md)
