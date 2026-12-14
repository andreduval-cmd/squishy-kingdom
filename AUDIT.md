# Squishy Kingdom playability audit

Reviewed the standalone game in `index.html` from `andreduval-cmd/squishy-kingdom` at `87a24d5`. The older HTML and ZIP are snapshots and remain unchanged. This review assumes early primary-school children who can read short prompts with some adult help. Confirm the age range before release.

## What changed

| Area | Finding in the original | Change in this build |
| --- | --- | --- |
| First minute | Help, a theme picker, fullscreen and a server decision delayed the first interaction. | Play goes straight to a large squishy. Ten squeezes give 25 extra coins. Help and fullscreen are optional. |
| Trust | Simulated players appeared online. A 40,000-coin unlock implied that friends could join. A duplicate name field also displayed zeroes. | The plaza is offline. Villagers use local names. Quiet play is free in Settings. Legacy ownership and name fields stay in saves, with no new charge or refund. |
| Skill and variety | Tapping quickly became less valuable than passive income. A player could go many boxes without a new species. | Star Pairs gives 30, 40 or 60 coins for matching 3, 4 or 6 pairs. No timer or penalty. Every third board awards a friend, prioritizing missing regular species. Boards 6 and 12 target Epic and Legendary tiers respectively, repeating every 12 wins. |
| Rewards | A slot-style reel delayed box results. A missed day reset the gift calendar. | Short reveal, full odds in Hall and optional daily gifts that continue after a break. Boxes still use random outcomes and in-game coins. No real-money purchase path was found. |
| League pacing | Pro required 300 income and 15 squishies. Master required 5,000 income. | Pro requires 60 coins per second, 8 friends including duplicates, and an Epic or better. Master requires 600 per second, a Legendary or better, and a completed climbing tower. Existing ranks stay earned. These are provisional tuning choices. |
| Collection and trading | One touch could sell or swap the only copy. Offers refreshed while a player was deciding. | Confirmation identifies the outgoing friend, last copies and return. Offers pause during the prompt. The home grid groups twins. The Book retains counts and family filters. |
| World | The spawn view gave little direction. Overlay labels collided. | Ten Map destinations, a clue for the next missing shard, decorated storefronts and smaller controls on short screens. Travel returns the boat to its mainland starting point. The maze and island still require exploration. |
| Towers | Completed relaxation floors restarted after a pause, and a delayed last-floor callback could affect a different run. | Advance to the next unlocked floor and check the active run before granting the final prize. The floor picker remains available. |
| Story and battles | The finale used threatening text, flashing horror art and rumbling audio. Healing at full health wasted a turn. | Help Magic Mochi break a spell with a three-friend team. Full-health healing preserves the turn. The game retains fantasy battles and equipment. |
| Comfort and access | Menu layers could steal input. Font loading depended on the network. | Focus isolation, keyboard tutorial controls, reduced CSS motion, saved audio and villager preferences, embedded Fredoka with its license, and local scripted Mochi tips. |
| Progress | Coin income began on the title screen. Leaving during a box reveal could discard recent changes. | Pause passive income before Play and in hidden tabs. Save before the purchase and after the reward. Version 15 adds squeeze and matching progress. Older versions of the game cannot read new codes. |

## Verification

Run `python tests/smoke.py` with Python Playwright and Chromium installed. The test serves the local page through a browser request handler and blocks other network requests. It checks squeeze payouts, three matching boards, daily gifts, box odds totals, purchases, sale cancellation, confirmed trades, reload, v14 import, navigation and horizontal overflow at 320×568, 390×844 and 1024×768. It also checks battle exit, tower entry, the tutorial, Prism, sailing, puzzle floor initialization and advancement, promotion and kingdom rewards.

The script initializes and steps all 2,000 relaxation floors and draws a sample. It supplies late-game state for the boss, victory and league checks. It does not establish that all levels are solvable or that the finale is balanced. Browser tests used desktop Chromium with emulated viewport sizes. No children participated.

## Before a public release

1. **Observe real play with caregiver consent.** See if kids can squish, find a pair, explain a trade, reach Prism, and return home without coaching. Record where they need help. Check legibility and touch accuracy on real small phones and tablets, especially in landscape. For pre-readers, prioritize spoken prompts and icon-led tutorials.
2. **Check the whole economy over longer sessions.** Compare time to Pro and Master with tapping, puzzles, boxes, towers and trading. Tower prizes scale with income and the weekly gift multiplier grows indefinitely. Test late balances, repeated holiday gifts, and long collections. Consider a direct choose-a-friend shop for kids who dislike random rewards.
3. **Test recovery and accessibility.** Local browser data can be cleared. Keep a backup code before moving devices. Test old save fixtures beyond v14, storage denial and corrupt saves. Canvas exploration and touch fidgets still need nonvisual equivalents. Reduced motion does not stop every canvas effect.
4. **Keep the offline boundary clear.** Gift and save codes are copyable. Gift redemption history belongs to each save, so codes cannot enforce one global transfer. Do not treat codes as proof of unique ownership. Review child privacy, parental controls and moderation before adding accounts, analytics, payments or online interaction.
5. **Plan maintainability.** The single file is portable but tightly couples timers, global state and drawing. Separate persistence, economy and scene updates in source while retaining an offline export. Profile on lower-end devices and test Safari and Android before release.
