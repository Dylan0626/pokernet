# PokerNet beta (Deliverable 7b)

Team 444-4: Dylan Ramsahai, Jacob Shimp, Kyle Chen, Rain Lin, Jinsong Lin

PokerNet is a phone web app for poker nights with friends. Players use real cards at the table, and PokerNet tracks the chips: each player's stack, bets, the pot, side pots, re-buys, and the final results. The host sets up the table, approves re-buys, awards pots, and closes the game.

This beta supports the five tasks from our task analysis (Section 11 of the requirements document) and is the version we will use for user testing.

## Installation

Nothing to install, and no account is needed.

- **Online:** open https://dylan0626.github.io/pokernet/ in a web browser. This is the easiest way to use it on a phone.
- **Offline:** unzip `PokerNet-beta.zip` and open `PokerNet-beta/index.html` in a web browser. No internet connection or server is needed.

## Runtime environment

- Any current version of Chrome, Safari, Edge, or Firefox. We tested in Chrome on macOS, at phone sizes of 390 × 844 (iPhone 12 to 15) and 375 × 667 (iPhone SE).
- On a laptop or desktop, the app is shown in a phone-sized frame. On a phone, it fills the screen.
- Plain HTML, CSS, and JavaScript. There are no frameworks or build steps.

## Getting started

The app opens on the Home screen (S-01) as the player Jordan.

- **Play as a player:** select Join table.
- **Play as the host (Marcus):** select Host a game.

Two helper pages sit outside the app. On a laptop, they're linked in the top-left corner.

| Page | Address | Use |
|---|---|---|
| Test tasks | `index.html#tasks` (online: https://dylan0626.github.io/pokernet/#tasks) | Starts any test task from its first screen. Each button resets the prototype first, so every participant starts from the same state. |
| All screens | `index.html#index` (online: https://dylan0626.github.io/pokernet/#index) | Jumps to any screen by its screen ID. |

### The five tasks

| Task | Role | Starts on | What to do |
|---|---|---|---|
| 1. Set up a game night | Host | S-01 Home | Host a game, choose blinds, buy-in, and stakes, create the table, invite a friend, let waiting players in, start the game, and pause the blind timer. |
| 2. Read game information during a hand | Player | P-01 Game Screen | Read your chips, the pot, and the amount to call. Open the Guide, then call. When the next card comes, the middle button changes to Check. |
| 3. Make a large raise safely | Player | P-01 Game Screen | Select Raise, then enter an amount with the presets, slider, or keypad. The button repeats the exact amount before anything is sent. For an all-in, press and hold the circle for one second. Letting go early cancels. |
| 4. Get chips and request a re-buy | Player | P-01 Game Screen (40 chips) | Open the Cashier, claim the daily chips, and request a re-buy. The request shows as waiting, then approved, then the chips are added to your stack. |
| 4b. Approve a re-buy | Host | H-03 Host Game View | Approve or deny Jordan's request. |
| 5. Resolve pots and close the game | Host | H-03 Host Game View (all-in hand) | Award the main pot and side pot, end the game, check the final results, and publish them. |

### Screens

| ID | Screen | ID | Screen |
|---|---|---|---|
| S-01 | Home | P-01 | Game Screen |
| H-01 | Create Table | P-02 | Poker Guide |
| H-02 | Lobby & Invite | P-03 | Raise Panel |
| H-03 | Host Game View | P-04 | All-In Hold to Confirm |
| H-04 | Award Pots | P-05 | Cashier |
| H-05 | Final Results | P-06 | Results & Progress |

## What is simulated

The real system runs on every player's phone. This beta runs on one device, so the other players and the server are simulated:

- One browser plays both Jordan (the player) and Marcus (the host).
- After you act, Marcus answers in about two seconds. Hands follow a script:
  - After you call on the flop, Marcus checks the turn and bets the river.
  - If you raise or go all-in, Marcus folds.
  - A new hand starts a few seconds after each hand ends.
- A re-buy request is approved about 3.5 seconds after you send it. The chips are added about 4.5 seconds after that, when the "hand" ends.
- Names, stacks, the side-pot hand, the leaderboard, and the hand history are sample data from our usage scenarios.

## Unsupported features

- No real multiplayer, networking, sign-in, or saved data. Reloading the page resets everything.
- Join with code goes straight to the table without asking for a code.
- The Custom blind template has no level editor.
- The TV switch, Copy link, Share to chat, and friend invites show a confirmation but don't send anything.
- The turn timer shows the time left but doesn't count down, so nobody times out.
- On the Host Game View, the host's own betting buttons stay disabled. The host's betting is not simulated.
- There is no Settings screen, so the colorblind display options from our requirements aren't included yet.

## Known issues

- Only Jordan's re-buy can be requested and approved.
- If you approve a re-buy as the host (Task 4b), the player's view doesn't update. The player's side of the flow is covered in Task 4.
- Opening the app at a screen's address (for example `#P-03`) loads that screen's sample data instead of continuing a session.
