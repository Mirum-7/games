# Igroteka UI kit

The approved direction is **B, Igroteka**. Players talk in person or on a voice call. Keep the next action obvious, let players put their phones down between turns, and make every match playable without a shared display.

## Visual references

| Screen | Phone | Desktop |
| --- | --- | --- |
| Home | [Start or join a room](igroteka/home-mobile.png) | [Start panel and game shelf](igroteka/home-desktop.png) |
| Lobby | [Room code, players and game](igroteka/lobby-mobile.png) | [Roster and host controls](igroteka/lobby-desktop.png) |

Use the warm dotted cream background, Manrope lettering, dark outlines, offset shadows, illustrated covers and automatically assigned avatars. Keep each player's avatar stable throughout the evening. Render the shelf from the game registry even when Words is the only entry. The prototypes use sample games and a screen switcher for design review. Omit these demo controls and sample entries in production.

The [interactive evening prototype](igroteka/evening.html) covers seven views. Follow the [Words rules](../games/words.md) for transitions, scoring and visibility.

| View | What players need |
| --- | --- |
| Word entry | Recipient when permitted, private input and submission |
| Active play | Permitted hints, progress and an explicit guess confirmation |
| Spectator | Revealed word, placement and remaining progress |
| Match results | Words, finish times, places and points |
| Evening standings | Point gains and changes in rank |
| Shared display | Large names, elapsed time and progress visible across a room |
| Finale | Podium, overall standings and a short recap |

## Ownership and public API

The platform owns navigation, room controls, device linking, connection status, system errors, evening standings and the finale. Games supply settings, match views and results inside the platform shell. All views consume the authorized data supplied by the [Game SDK](../architecture/game-sdk.md). The shared display receives only public data, even when linked to a host. Never conceal secrets with CSS.

The platform consumes `@games/ui` directly. This package owns semantic design tokens, Tailwind and shadcn/ui primitives, reusable player and score components, responsive layouts and shared Anime.js effects. Expose a documented subset through `@games/sdk/ui` using the same implementations. Keep game rules and server imports independent of React, styles and browser libraries.

| Game UI | How to compose it |
| --- | --- |
| Standard | Words uses SDK components and the platform theme throughout. |
| Mixed | Combine an original game card with SDK buttons, timers or avatars. Override selected tokens locally. |
| Custom | Use the SDK state and action hooks with the game's own components. The platform shell remains available. |

Workspace games and future external packages use the same public SDK exports. Avoid deep imports, global resets and dependencies on the platform's internal markup. Scope game styles and token overrides to the game root, including its dialogs. Verify that returning to the lobby restores the platform appearance.

## Verification

Use Storybook as the shared development catalog. Show interactive states, long Russian names and words, narrow screens, large displays and mixed component examples. Check keyboard navigation, focus, accessible labels and status cues independent of color. Animate rank changes with Anime.js. Show final scores immediately when reduced motion is enabled.

Use a fixture game to verify both component substitution and complete UI opt-out. Once local Storybook exposes its component manifest through `@storybook/addon-mcp`, enable the project connector and verify that Codex can find a component and read its documentation. Keep Storybook and MCP private and optional at runtime.
