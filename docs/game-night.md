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

Keep fractional awards through aggregation and round only for display. Compare underlying scores for ranking. Equal totals share a rank, including first place.

## Playing again

Playing again from the finale returns the group to the same lobby with the same room code and standings. Returning to the lobby awards no additional points. Create a new room to start everyone at zero.

## Synchronized presentation

The room stores a presentation phase. A live match takes precedence over the lobby. Finishing a match commits its awards and enters `RESULTS` together. Cancellation restores `LOBBY`. The host sends `room.present` with the current `hostEpoch`, `lobbyId` and target `phase`.

- From `RESULTS`, advance to `STANDINGS`.
- From `STANDINGS`, return to `LOBBY` or show `FINALE`.
- From `LOBBY` with scored players and no live match, the host may also show `FINALE`.
- From `FINALE`, return to `LOBBY` with readiness cleared.

Each transition changes the lobby ID. A delayed request cannot advance a later presentation. All devices restore the same phase from the snapshot. Only a live transition from results to standings animates the awards. The standings include everyone who received a starting score, including players who have left.
