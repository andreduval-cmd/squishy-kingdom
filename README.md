# Squishy Kingdom

A fork of [smdbcba/squishy-kingdom](https://github.com/smdbcba/squishy-kingdom), adding real multiplayer to the existing collecting and exploration game.

Enter a shop or city venue to explore three connected areas in a full-screen view. Walk between them or tap the room names. The main hall keeps the building’s original activity. In Crystal Hunt, collect four glowing gems in sequence for 25 coins and two crystals. In Spring Steps, jump and land on the three gold drums in order for 25 coins, six timber and four fabric. Each side room awards its prize once per visit. Materials go into your cargo. Choose Exit to return outside.

### World menu

Tap the minimap to plan a route. Use the upper-right menu for Treasure, Roof runs, Trade, friends, settings and camera options. The four tabs are Squish, Boxes, World and Book. Book → Kingdom shows league progress and box odds. The crown button in the World menu opens your own kingdom.

### Plush moves

- Push the joystick to the edge to sprint, or hold Shift with the movement keys.

- Tap Jump or Space to jump. Hold for up to 0.85 seconds, release for a higher jump and tap again in the air for one extra flip.
- Press R or swipe down on Jump. Sprint first to slide, or use the same button in the air to slam down and bounce nearby toys.
- Stand next to a rooftop building and press C or tap Climb. At a doorway, swipe up on Enter to climb. Jump from the roof to resume bouncing.
- Press F or tap Grab near a striped ball, plush fruit or gift. Aim with the camera and use Throw to pass it to another player. Loose toys return to their starting places after 12 seconds. The game server handles possession and flight in shared spaces.

### Friends and direct invitations

Open **Friends** in a multiplayer room to add another player. The recipient can accept or decline. Accepted friends see each other’s online status across rooms. Solo players appear offline. The list uses the browser’s game cookie and persists in the server database. Clearing that cookie or switching browsers creates a different identity. Names in the list reflect the name shown when the request was sent.

Choose **Invite to party** to start or share Party Chat. Accepting joins the sender’s game room and party muted. **Invite to kingdom** opens your island for visits and sends the invitation directly. Keep your island open until guests leave. Both actions are also available from the corresponding party or kingdom screen. Invitations expire after two minutes. **Remove** ends the friendship and cancels pending invitations.

### Game Voice and Party Chat

Open **Voice** in a public or Friends room. Both channels are optional and start muted. Choose **Leave voice** to switch channels.

- **Game Voice** lets you hear nearby participants in the same scene. Voices play at full volume within three world units and fade to silence at twelve. The server stops sending audio beyond that range, between buildings and across city boundaries. Public participants may be strangers. Proximity uses player-reported positions, so keep private information out of game chat.
- **Party Chat** keeps up to eight participants at full volume across distances and buildings within the same game room. Choose **Start party** and privately share the ten-character code. Friends enter that code under **Join party**. Anyone in that game room with the code can join. The code expires when the last participant leaves.

**Turn on mic** requests permission. **Mute mic** releases the microphone. Mute beside a name silences that person only for you. Closing the panel keeps voice active. Hiding the page leaves Game Voice or pauses Party Chat with the mic off while connected. Disconnecting, leaving the world tab or entering a separate kingdom visit ends the session. Rejoin manually to resume. Solo games have no voice channel.

The game server relays live audio over the room WebSocket without recording it. The relay can access audio, so this is not end-to-end encrypted. Use HTTPS or localhost and a browser with Web Audio and AudioWorklet. Each active microphone sends 16 kHz mono PCM16 in 40 ms frames, about 32 KB/s per listener before overhead. Run `npm run test:voice` to exercise two browser clients with simulated audio devices.

**Play:** [Squishy Kingdom on Railway](https://squishy-kingdom-production.up.railway.app)

## One world and one character

Walk or drive east from Crown Plaza along the path through Whisper Woods. Thirteen rainbow bridges connect the kingdom and nine regions. **World** shows friends, your level, lanterns and connecting roads. Choose a land for automatic steering. Move manually, click the ground or tap **Stop** to take over. **Ride to New Squish City** starts a guided trip. Optional fast travel remains on the local maps.

Cross a bridge to light it for everyone in your room. First visits give personal XP. Stars, shards, league promotions, wins, puzzles and regional rewards advance one level. Version 18 adds your outdoor location, current ride, regional trail steps and personal lanterns to the save. Version 19 keeps those saves and adds three stamp slots, three trail checkpoints and five lanterns. Codes from before version 18 start in the plaza. Rooms, races and temporary activities do not persist across sessions.

The server and clients use one outdoor coordinate system in `assets/routes.js`. `assets/realm.js` handles movement across regional boundaries, route planning and the world chart. The renderer loads nearby scenery as you approach. Regional races and forts keep their own coordinates. Buildings have separate interiors.

## Inside the nine cities

Each city has two local landmarks, a garage and a cottage. Walk to the gold step and press **E** or tap **Enter**. For direct access, open **Local** and pick a building under **Indoor adventures**. Tap **Adventure** to review instructions or restart. **Exit** or **M** returns you to the street with your ride.

The 36 challenges use nine game types. Deliver a skier to the lodge, light the lighthouse, play the observatory melody, or match gems in the vault. Friends in the same multiplayer room see one another when they enter the same building. Each player solves their own challenge. First clears give 120 XP and 60 coins. Replays give 30 XP and 15 coins.

Version 20 saves each completed adventure and the outdoor return point. Unfinished indoor rounds restart on entry. Earlier versions keep their existing progress. Challenge definitions live in `assets/venues.js` and city art in `src/localArt.js`. Run `npm run build` after changing the 3D source.

## Southern cities

Follow the gold arrow to a key and set three clock times in Clockwork City. Catch five flying letters in Cloud Harbor, with an option to pause the wind. Find four matching pairs in Sunstone Oasis. Each first victory earns a stamp, 300 XP and 150 coins. Use **Restart trail** on the local map to play again.

The four-corner button beside the camera controls opens a full-window view and requests browser full screen where supported. Tap it again to restore the tabs and chat.

## New Squish City and the travel passport

Follow the gold arrow, cross ramps to leap through rings, and tap **Local** for time trials, a bubble chase, pillow building and the three-stage Stiff-Bot rescue. Visit the garage to choose four rides, five colors and three tunes. Press **H** to honk.

XP unlocks companions and cottage decorations. Level 12 enables hovering by holding Squish in the hover pudding. Version 17 saves include passport stamps, XP, garage choices and cottage settings. The game accepts earlier codes.

Invite rooms allow a driver to switch on sharing. A nearby friend can then use **World → Ride with friend**. A race sign-up starts an eight-second entry window in that region. The server tracks gate order and times. Fort blocks are shared per region across the room. The track uses client-reported positions, so times are for casual play. Progression, minigame scores and items remain local.

Public rooms have generated names and preset chat. Friends rooms still support free text. **Settings → Family settings** can lock the browser to solo play with a PIN. This local preference does not apply across devices and can be cleared with browser data.

## Six stars of Prism

Use **Play with friends** to create or join a room, or **Play solo** to explore offline from other players. New players start in the plaza. The star banner opens the adventure journal and voice guide controls. The guide uses browser speech synthesis where supported, alongside on-screen text.

Click or tap the ground to move. In 3D, drag to look, scroll to zoom and press **V** to switch between first and third person. **M** opens the map or exits a building. Gold highlights the next stop. At a door, press **E** to enter, then press **E** again for that building’s shop, tower or menu.

The six adventures alternate between collecting stars, stepping on musical pads and rolling a moon through a goal. Complete them in order for a crown. Other players in the same building are visible. Each player has their own challenge objects, scores and rewards. Version 16 saves include completed adventures and still accept older codes.

## Premium interface

The title screen and collection banner use original generated miniature-kingdom artwork. The game includes a responsive desktop room sidebar, mobile controls, local vector navigation icons, refined menus, theme-aware surfaces and reduced-motion support. World buildings, trees, paths and garden details are painted directly on canvas. Existing maps, collisions and save formats are preserved. Art direction and the exact generation prompt are recorded in `assets/ART-DIRECTION.md`.

## Plush 3D world

The main world uses locally bundled Three.js geometry: rounded cottages and towers, arched roofs, lit windows, gardens, trees, a shoreline, a boat and Shell Island. Characters are real 3D plush models with eyes, smiles, ears, feet, hats and avatar colors. A damped camera follows the player; movement eases in and out, with a soft bouncing walk cycle.

Use **WASD / arrow keys** or the touch pad to walk, **E** or the door button to interact, and **hold Q, Squish me, or your character** to compress the plush body. Releasing it springs it back. Tap Jump or press Space to jump. Toggle Sprint or hold Shift to run 60% faster on foot. Third person follows behind your plush outdoors, indoors and on kingdom visits. Hold a direction to run straight as the view swings behind you. Release and push again to steer from the new view. Swipe or drag to look around. Building placement keeps its overhead view. Friends see live movement, appearance and squishing. The +/− controls adjust the camera zoom. Squishing the avatar is cosmetic; the existing cozy-corner coin rules are unchanged.

`src/world3d.js` is the renderer source; `npm run build` updates the committed `scene3d.js` bundle. Runtime assets are served locally, without a Three.js CDN. Static scenery is merged by material, shared geometry is cached, pixel ratio is capped, and disconnected avatar labels are disposed. WebGL failure falls back to the earlier canvas world. Towers and battle scenes retain their existing minigame views.

## Play locally

Install Node.js 22 or newer, then run:

```sh
npm ci
npm start
```

Open http://localhost:3000. Choose a display name and **Join public**, or **Create friends room**. Open the game in another browser to see a second real player. To play across devices on the same network, visit the server computer's LAN address on port 3000. Internet play requires hosting the server below.

Friends rooms are free. **Copy invite** shares a URL with a random 12-character room code. A friend can open that link or enter the code in the room chooser. Anyone with the invite can join. Room limit: 24 players. Empty rooms expire after ten minutes; restarting the server clears all rooms. Invite links contain no save data. Clipboard copy requires HTTPS or localhost; otherwise the chat displays the link for manual copying.

## What works

- Real WebSocket connections, room membership and live player counts.
- Avatar appearance and world movement sent ten times per second, with interpolated peer rendering.
- Room chat, speech bubbles, arrival/departure notices, safe text rendering, message length and rate limits.
- Public rooms with automatic overflow, isolated invite rooms, solo mode, heartbeat cleanup and reconnect backoff.
- Existing collecting, NPC trading, battles, towers, quests, avatar editor and version 18 local saves.

The shared system covers presence, chat, rides, races and forts. Progression, enemies, coins, collections, gifts and NPC trades still run locally. Players cannot directly trade inventories or share battle rewards. There are no accounts, cloud saves, chat history, moderation console or authoritative economy yet. Display names are not verified identities. Client-reported world positions are bounded, but movement and unlocks are not enforced by the server. Do not use this version for purchases or a competitive economy.

## Host online

Run one persistent Node process or the included Docker image behind an HTTPS reverse proxy that forwards WebSocket upgrades to `/multiplayer`:

```sh
docker build -t squishy-kingdom .
docker run --rm -p 3000:3000 -e PORT=3000 squishy-kingdom
```

The same process serves the game and its WebSocket endpoint; no frontend URL editing or API keys are needed. `PORT` defaults to 3000; `HOST` defaults to `0.0.0.0`. Health endpoint: `/health`. The proxy must preserve the original `Host` header, or set `ALLOWED_ORIGINS` to the exact HTTPS origin (comma-separated for multiple origins). A single instance keeps rooms in memory; multiple replicas require a shared room service before scaling.

GitHub Pages can serve solo play, but cannot run this Node server. The live deployment runs on Railway from `feature/live-multiplayer`. `.railway/railway.ts` records the Docker builder, health check, branch and single-replica setup. Railway assigns the process port; the generated public domain routes to port 8080. Use the Railway CLI's `config plan` before `config apply` to review infrastructure changes. On Windows with a locally installed CLI, set the `_` environment variable to the absolute `railway.exe` path so the Railway TypeScript SDK can locate it.

## Verify

```sh
npm test
npx playwright install chromium
npm run test:browser
```

For an installed Edge browser, set `BROWSER_CHANNEL=msedge` before the browser test. Server tests use real WebSocket clients. Browser tests exercise two players, movement, appearance updates, chat injection handling, reconnects, solo switching, private invites, mobile width, mouse navigation, camera switching, all six star challenges and save migration. GitHub Actions runs both suites.

## Next milestones

1. Select a persistent host and configure HTTPS, operational logging and abuse handling.
2. Add accounts and server-owned inventories, then atomic player-to-player trading.
3. Move battles, rewards and progression validation to the server for co-op gameplay.
4. Add reporting, blocking and moderation before opening public chat broadly.

The historical HTML export and ZIP from upstream are retained as reference. `index.html` is the current game entry point. Upstream does not include a license file; this fork preserves its original attribution and does not add a license for upstream code.

## Personal kingdom and navigation

A persistent map shows all nine connected cities, roads, beacons and players. Click it to choose the existing guided road route. The map hides inside buildings.

My kingdom opens six personal building plots in a 3D preview. Finish a city route or an indoor adventure to earn timber, fabric and crystals in a backpack. Return to a cottage near a city’s south road to bank supplies. Build cottages, gardens, workshops and crystal towers, each with three levels. Workshops add two timber per adventure; city contracts give one completion bonus. Enter my kingdom opens a walkable 3D island. Use WASD, arrows, touch controls or ground clicks. Select one of six building slots and click Place / move, then choose clear ground. Buildings cannot overlap or block the arrival area. New buildings spend supplies; moving existing buildings is free. Positions are included in the save.

Version 21 saves include the storehouse, backpack, plots, upgrades and contract. Older saves receive an empty estate. Progress is still device-local and exportable until cloud accounts are connected. A dedicated Supabase project was approved but project creation was blocked by organization billing; no cloud account or cross-device persistence is active yet. The economy remains client-owned.

Run `npm run test:kingdom` for city navigation, adventure reward, banking, spending and save migration checks.

### Friends visiting kingdoms

From inside your kingdom, press Invite friends, then Copy invite. The recipient opens the link and presses Visit invited kingdom. Up to 12 people can share the island, with live movement, appearance and layout updates. Only the connected host can edit; the server rejects guest layout changes. Guests do not receive the host’s stockpile or save. Leaving the hosted kingdom ends the visit and invalidates its link. Hosting again creates a new link. Islands remain device-owned until cloud accounts are connected; offline visits are not available.

`npm run test:estate-world` checks two independent browsers, walking, pointer placement, free relocation, inventory costs, save round-trip, guest restrictions, mobile and host departure. Server tests cover edit authorization and invalid/offline invites.

### First cottage guide

Opening Build first cottage grants an empty kingdom 12 timber and 8 fabric once, enough for a cottage. The three-step guide explains the gift, selects an empty plot and cottage, and guides ground-click placement. Invalid spots spend nothing. Players can skip and resume the guide; completing a cottage dismisses it. Existing kingdoms with buildings are marked complete without receiving the gift. Visits to friends never grant materials. Grant and tutorial flags travel with the device-local save and exported codes.

`npm run test:starter` verifies the mobile tutorial, invalid placement, skip/resume, actual ground-click building, and grant persistence across reload and save import.

### Phone controls

Portrait and landscape use the same controls. The upper-right menu opens navigation, chat, audio and display options. Full screen is optional. Drag the left stick for analog movement and swipe the city with a second finger to orbit the camera. Tap the ground to walk, or use WASD and arrows. The island uses the same stick and reserves ground taps for walking or placing buildings.

Run npm run test:landscape in Chromium to check simultaneous touch input and small-screen layouts.

### Rooftop bouncing

On foot, approach a building and jump toward it. The roof compresses, then launches you automatically. Steer toward the next roof or release movement to settle on the same one. Jump again to launch from rest, or walk off to return to street level. Gardens stay at ground level. The same controls work on personal kingdom buildings and while visiting friends.

Run npm run test:roofs for the plaza, city and cottage routes. The server test suite also checks rebound timing and landing recovery at several frame rates.

### Rooftop challenges

Open Roof runs outdoors in Crown Plaza or any of the nine cities. Jump toward the coin and follow the arrow from roof to roof in order. You can settle on a roof and jump again. Touching the street ends the attempt. Tap the progress indicator to restart or leave.

Each roof adds 25 coins to the run. Finishing at the crystal pays the coins and puts the materials in the backpack. Golden hop (2 roofs) pays 50 coins, 8 timber, 4 fabric and 2 crystals. Crystal circuit (4 roofs) pays 100 coins, 18 timber, 10 fabric and 4 crystals. Both are repeatable. Enter your kingdom and unload the backpack to spend materials. Finished rewards are saved locally. Unfinished runs reset on reload.

### Racing friends on rooftops

Create a Friends room, open Roof runs and choose Race friends on either course. Copy the invite from the lobby. Friends join the room, open Join roof race and press Join race. The host starts the four-second countdown once at least two players have joined. Players move to the same start and race for up to two minutes. Tap the progress indicator to check the standings or leave.

The server checks the starting location, course order, reported position, jump height and timing. The first valid finish earns 50 extra coins and 3 extra crystals. Other finishers earn the usual course rewards. Missing a roof and landing on the ground ends the attempt. Progress and prizes remain device-local. Movement is client-reported. Disconnecting forfeits the race and cancels it if fewer than two remain before a win.

Run npm run test:roof-race for a Friends room with two browsers, countdown and different winner and runner-up payouts.

### Friends leaderboard and weekly rewards

Open Roof runs → Leaderboard & weekly rewards. Each city and course has weekly and all-time rankings, ordered by wins and then best time. The board compares your results to players from your previous Friends races. Only server-accepted finishes count, starting with the leaderboard release. Browser identity uses an opaque HTTP-only cookie. Clearing that cookie or changing browsers creates a new identity. Records are separate from exported game saves.

Weeks start Monday at 00:00 UTC. Claim each milestone once in the current or following week. One finish earns 8 timber, 4 fabric and 1 crystal. One win earns another 12 timber, 8 fabric and 3 crystals. Three wins earn another 18 timber, 10 fabric and 6 crystals. Claims add directly to the current device’s kingdom storehouse.

The production container stores SQLite data under /data/rooftops on the Railway volume mounted at /data. Keep one replica and preserve the volume during upgrades. Outside Docker, set ROOF_DB to a writable SQLite file for persistence. The default test database is in memory. Use Node 24 for the built-in SQLite module.

The elevated chase camera starts facing north. Swipe or drag to adjust heading and tilt, or hold J and L to turn left and right. Movement follows the visible camera direction. During guided walks, manual turns take priority before automatic tracking resumes.

## Treasure trails

Open **Treasure** in Crown Plaza or any city and choose a destination to walk there. Use the action bar or E to open chests, harvest cotton, dig for crystals or take a 30-second speed or jump boost. Taking a power-up replaces the previous one. Race challenges disable these boosts.

Jump beside a cracked crate and press Slam (R) in the air. The passage stays open for two minutes for everyone in that multiplayer room. Inside, collect three stars in order, jumping through the middle one. Open the vault chest for 100 coins, four timber, four fabric and five crystals. Each player has their own five-minute chest timer per region. Take the materials in your backpack home to build.

Run `npm run test:treasure` with Playwright Chromium installed to exercise navigation, two-player passage entry, personal rewards, save encoding and city travel.

## Pillow Rumble

Choose **Treasure → Pillow Rumble → Enter arena** from any city or Crown Plaza. Friends in the same room can join mid-round. Defeat two puffs to wake King Tuft. Use **Chase & bounce** to approach and jump, tap again in the air to slam, or use Grab and Throw (F) to hit enemies with toys. Jump over the expanding pink ring when the king lands. Getting hit knocks you back without costing supplies.

The server runs one fight per room. Everyone still in the arena who landed a hit earns 120 coins, six timber, six fabric and four crystals at victory. Another round begins after 12 seconds if anyone stays. Solo mode runs the same encounter locally.

Run `npm run test:arena` for a two-browser co-op battle and a solo touchscreen run.

## Sky Stitch

Open **Treasure → Sky Stitch → Start crossing** from the plaza or a city. Players in the same multiplayer room share the course, gate and moving cushions. Use the action bar for guided jumps or steer and jump manually. Ride the moving cushions, launch from the gold spring and press both switches to lower the gate. A missed jump returns you to your latest cushion.

Finish for 90 coins, eight fabric and three crystals. If two different players activate the switches, finishers receive two extra crystals. The shared course resets when everyone leaves. Solo players can operate both switches themselves.

Run `npm run test:sky` to play through the course in two browser sessions and in solo touchscreen mode.

## Cloud Rescue

Choose **Treasure → Cloud Rescue → Go to the island**. Launch with a chick and steer with A/D or the stick. Tap Flap or press Space for a burst of lift. The middle ring is higher. Landing happens automatically after each crossing. Fly back for another chick or have friends join the same room and fly together.

Each delivery pays 30 coins and three fabric plus 10 coins per ring. When all three chicks are home, each contributor still in the activity earns three crystals, increased to five if different players made deliveries. An unfinished flight releases its chick when the carrier leaves. The next flock appears after 12 seconds.

Run `npm run test:rescue` for two-browser and solo touchscreen coverage.

## Yarn Rally

Open **Treasure → Yarn Rally → Enter the mill** from Crown Plaza or a city. Players in the same room share one ball. Walk into it for a soft push, roll into it for a stronger hit or jump and slam nearby to send it bouncing. Use **Dash to gate** to run behind the ball and charge toward the highlighted goal. Steer to cancel the approach.

Clear three gates in order. Each contributor still in the mill at the finish gets 100 coins, 10 fabric and three crystals. If at least two players helped and stayed, each earns five crystals instead. A new round begins after 12 seconds.

Run `npm run test:yarn` for two-browser and solo touchscreen coverage.

## Moonstone Hollow

Choose **Treasure → Moonstone Hollow → Enter the mine** or finish one of the five extended bridge routes. Players in the same room and stage share the gate and guardian. Existing bridge unlocks carry over.

Slam both gold stars using the action bar or jump and slam manually. Walk under the rollers and board a cart. Tap Jump once per barrier when prompted. A missed jump sends only that rider back to the station. Jump over the guardian’s shockwaves and slam all three seals. Each rider opens the chest for 160 coins, 8 timber, 5 fabric and 6 crystals. If multiple players activated stars, everyone who claims a chest earns 2 extra crystals.

## Bridge trails

Open **World** to choose a destination, or walk up to a bridge. Each of the 13 crossings has two to five stages. Cross the first bridge from Crown Plaza through Sky Stitch and Yarn Rally to reach New Squish City. The trail HUD shows the destination and current stage. Press **Continue** after a win. **Retreat** leaves you on the approach and preserves completed stages. On the chart, purple means unstarted, gold means in progress and green means open.

An open bridge works both ways. Travel from the city passport is instant when there is a complete chain of open bridges. The world chart still offers walking routes and replay. Players in one multiplayer room share the same bridge stage, with separate progress for each traveler. Friends who already cleared the stage can replay it to help. The shorter Treasure activities are practice sessions with their own simulations.

* Sky Stitch has timed barriers. Queue a guided jump or jump through the gap.
* Yarn Rally has a moving spool and three new gates on the return leg.
* Pillow Rumble adds jumping puffs before King Tuft.
* Cloud Rescue adds crosswinds and requires one ring per successful flight.

Each of the nine cities has four outer promenade stars. Collecting all four in a city grants four crystals. Old saves retain their location, city stamps and kingdom. The new bridge and promenade records start empty.

The ordered routes are in `assets/routes.js`. Run `npm run test:journeys` for the multiplayer crossing, solo route, replay, checkpoints and both approach directions on every bridge.
