# Words

Words is a competitive guessing game for 3–12 players. Everyone contributes one secret word and tries to guess the word assigned to them. Players talk in person or over a voice call. They manage turns and settle correct guesses themselves.

## Set up the match

Shuffle the players into one directed cycle. In a cycle of Alex → Sam → Jo → Alex, Alex writes for Sam, Sam writes for Jo, and Jo writes for Alex. No one writes for themselves, each player receives one word, and no separate groups form.

Each author sees the recipient by default. If the host enables hidden recipients, withhold the recipient's name and identifier from the author during setup. Each player submits a nonblank word of up to 80 UTF-16 code units after trimming. Once every assignment has a word, lock the assignments and the scoring roster, then start the elapsed clock. The cycle has no role in turn order.

## Play and visibility

Players ask yes-or-no questions aloud. On a correct guess the player confirms it on their device. The first accepted confirmation fixes their place and elapsed time. The server orders simultaneous confirmations by acceptance order. Retrying or tapping twice cannot claim a second place.

| Viewer | Information during guessing |
|---|---|
| Active player | Other players and their words, progress and places |
| Player who confirmed a guess | All words, including their own, and their result in spectator mode |
| Shared display, waiting member or voluntary leaver still in the room | Public progress, elapsed time and places only |

The [game module](../architecture/game-sdk.md) produces each authorized view on the server. Host privileges never reveal extra words. Every payload, including events, must omit the secret value of any assignment hidden from the viewer.

## Departures and finish

Losing connectivity preserves participation. An explicit departure has different effects by phase.

- **During setup**, remove the departing player from the cycle and connect their predecessor to their successor. Preserve unaffected assignments and words. If fewer than three remain, return to the lobby without scoring.
- **During guessing**, preserve the words, scoring roster and existing places. A departing author’s word remains guessable. Anyone leaving before guessing receives zero. Recheck completion immediately.

Give every assignment an opaque version independent of the recipient's identity. Replace that version when the recipient changes. Reject late submissions for the old version even if setup is still open. The author must explicitly confirm reuse of their previous word or enter a new one. With hidden recipients, explain that the assignment changed without identifying the new recipient.

End when every remaining player has guessed or when the host ends guessing early. Reveal the final words, places, times and awards. Anyone without a confirmed guess receives zero and no place. For place `p` starting at 1 and roster size `N` at the start of guessing, award `100 × (N − p + 1) / N`. Apply awards using the [game night rules](../game-night.md).
