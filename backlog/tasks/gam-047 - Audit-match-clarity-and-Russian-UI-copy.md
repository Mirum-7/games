---
id: GAM-047
title: Audit match clarity and Russian UI copy
status: Done
assignee: []
created_date: '2026-12-18T16:51:03Z'
updated_date: '2026-12-18T17:07:07Z'
labels:
  - ui
  - audit
dependencies: []
ordinal: 42000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Assess how quickly players can return to conversation at the table or on a voice call. Check DRAFT-028, DRAFT-030 and DRAFT-033 for related findings. Audit only. Leave product changes for a separate decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Walk through Words from setup through results and replay as host and player without a shared display. For each phase identify whose turn it is, the next action and what waiting players see. Check the optional display separately.
- [x] #2 Review Russian labels, instructions and results for ambiguity, tone and consistent terminology. Suggest concise alternatives for unclear text.
- [x] #3 Record coverage, gaps and prioritized findings in Backlog.md with reproduction steps and screenshots where useful. Link existing findings from GAM-037 or related drafts instead of duplicating them.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### Walkthrough

Local Chromium, three isolated 390 × 844 sessions (host and two guests), four matches. The first ran through results without a display. A display joined for standings and the finale, then disconnected before the second start. The second ended early. The third used hidden recipients and a 1440 × 900 display. Disconnected it before standings and replayed through fourth results on phones alone.

| Phase | Who acts next | What everyone else sees |
| --- | --- | --- |
| Lobby | Host selects Words. Everyone taps «Я готов». Only the host starts at 3/3. | Names, readiness count and host badge. Rules explain taking turns and asking friends to validate guesses. |
| Setup | Everyone submits independently. The field names the recipient or says «Секретное слово» in hidden mode. | After submission «Слово принято! Ждём остальных» and named readiness. The last submission starts guessing automatically. |
| Guessing | Players decide speaking order aloud. Everyone still guessing can claim a place. | Same prompt, elapsed time, count, other players’ words and places. No speaker indicator. Others answer yes or no aloud. |
| Confirmation | Guesser taps «Я угадал». «Ещё угадываю» safely returns. «Да, угадал» locks time and place after a clear warning. | Confirmed players see their answer, place, time, all words and an invitation to help. Others keep guessing. The host can still end play. |
| Results | Last confirmation or host finish opens [results](../assets/GAM-047/results.png). Host opens standings, then lobby or finale. | Guests see «Ждём ведущего», awards and revealed answers, then cumulative totals and finally the winner. |
| Replay | Host taps «Сыграть ещё раз». Everyone must ready up again before host start. | Same game, roster and scores, readiness back to zero. |
| Optional display | No game input needed. | Ready names and count, then [elapsed time, count and places](../assets/GAM-047/display.png). No live words observed. Answers appear at results. |

### Findings in priority order

1. **High — [DRAFT-034](../drafts/draft-034%20-%20Clarify-spoken-turns-and-guess-confirmation-in-Words.md).** Skip lobby rules and submit the third word. All phones invite questions at once. [«Подсказки»](../assets/GAM-047/guess.png) lists exact answers that a newcomer might read aloud. The irreversible confirmation explains recording but omits group agreement. Suggested prompt «Договоритесь, кто начнёт. По очереди задавайте вопросы вслух. Отвечайте только „да“ или „нет“». Heading «Слова других игроков». Confirmation «Друзья подтвердили, что вы угадали?» with «Да, записать результат». Keep the warning. No automated turn order needed.
2. **Medium — [DRAFT-035](../drafts/draft-035%20-%20Explain-early-results-and-replay-in-Words.md).** Confirm one guess, then finish as host. Only the host gets advance notice. [Guests see +0](../assets/GAM-047/early.png) with no reason. Suggest «Ведущий завершил партию. За неугаданные слова — 0 очков». From the finale, «Сыграть ещё раз» opens the [lobby with scores intact](../assets/GAM-047/replay.png). Suggest «Вернуться в лобби» with «Очки вечера сохранятся».
3. **Medium — [DRAFT-033](../drafts/draft-033%20-%20Make-Words-results-and-revealed-answers-easy-to-match.md).** Finish out of roster order. The first score belongs to Лев and the first answer to Яна. Reproduced with three players.
4. **Low — setup and tone.** With visible recipients «Слово для игрока Яна» reads awkwardly. Use «Кому загадываем» followed by the unchanged name and label the field «Секретное слово» in both modes. «Готовы» changes meaning after the lobby. Use «Загадали 1 из 3». The direct, friendly waiting messages work well. «Ответ найден» avoids masculine first-person wording on the initial guess button.

### Related evidence and limits

[GAM-037](gam-037%20-%20Audit-the-local-game-night-UI-and-UX.md) already covers [DRAFT-028](../drafts/draft-028%20-%20Prevent-accidental-setup-cancellation-and-explain-the-return-to-the-lobby.md) (high, leave setup with three players) and [DRAFT-030](../drafts/draft-030%20-%20Clarify-whether-a-cancelled-first-match-should-allow-a-finale.md) (medium, finish the evening after that cancellation). Reviewed both reports without repeating cancellation. No physical devices, live voice group, measured attention times or late joiners. Rapid scripted confirmations explain 0:00 times. Priorities reflect likely confusion, not measured error rates.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Four local matches. Prioritize spoken turn order and group confirmation (DRAFT-034), then clarify early finish and replay (DRAFT-035). Independent review found no blockers. The pinned bar covers the second score in the replay capture. Browser text confirmed all three scores persisted. No application changes.
<!-- SECTION:FINAL_SUMMARY:END -->
