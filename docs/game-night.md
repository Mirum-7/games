# Game night standings

One [room](architecture/rooms.md) holds a shared scoreboard across matches. A player can earn up to 100 points per match regardless of game or duration. If a game declares joint winners, each receives 100. The game defines individual awards. The platform owns the running totals and displays them in the lobby.

## Joining and returning

Set a new player's starting score immediately before their first match. Use the lowest current player score, or zero when no one has a score. A shared display never occupies a scoring position. A player who joins mid-match waits for the next match and earns nothing from the one in progress.

Keep the previous total for a returning player recognized in the same room. Reconnecting, switching linked devices or transferring host rights cannot grant another starting score.

## Worked example

Five friends finish a [Words](games/words.md) match in the [approved prototype](design/igroteka/evening.html).

| Player | Before | Place | Award | After |
|---|---:|---:|---:|---:|
| Masha | 210 | 1 | 100 | 310 |
| Sasha | 240 | 3 | 60 | 300 |
| Anya | 145 | 2 | 80 | 225 |
| Dima | 165 | 5 | 20 | 185 |
| Lyosha | 100 | 4 | 40 | 140 |

A sixth friend who arrived during this match starts the next one with 140 if the group stays together. Their arrival did not change the five-player awards.

## Results and finale

Apply each match result once. Persist the awards and updated totals together with match completion. Reopening results, replaying an animation or retrying a request cannot add points again.

Show the match results first. Animate the gains and rank changes on player devices and the optional display. Show the final standings immediately when motion is disabled. The host can return to the lobby or end the evening with a short podium and the complete standings.

**Proposed defaults** — Keep fractional awards through aggregation and round only for display. Compare underlying scores for ranking. Equal totals share a rank, including first place.

**Replay proposal for review** — Playing again from the finale returns the group to the same lobby with its standings intact. Start a new room for a fresh scoreboard. This keeps one scoreboard per room and avoids silently clearing saved results.
