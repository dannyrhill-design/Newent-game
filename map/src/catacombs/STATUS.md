# The catacombs: where the work stands (paused 26 December 2026)

Nothing here is reached from the main game yet, and nothing has to be.

**Done.** The layout of 80 rooms and their tunnels (`layout.js`), the building kit (`kit.js`, `shell.js`, `assemble.js`, `stuff.js`), the light and picture (`view.js`), one place put up and taken down in steps (`place.js`), and a first version of all 24 styles of room, the starting room and the tunnels (`rooms/`). All seven vials and their plinths for statues are placed.

**See a room.** `npx vite --port 5199` in `map/`, then `/catacombs-lab.html?style=banquet&n=0&q=medium`; in the console `lab.see(x, y, z, yaw, pitch)`. The first `n` of a vial style is the one with the vial.

**Written last and not looked at yet.** The banquet's glass of blood, the red skull at the foot of a pier, the empty clothes waltzing in the ballroom and standing in the throne room, the pool room's new ceiling, the saints' heads, the spread of the water drops. They build without errors, but nobody has seen them.

**Still to do**
1. Walking and what stops you (`solid.js`: `kit.solids`, `pits`, `floors`), doors at both ends of a tunnel, building ahead and dropping behind, `catacombs.html` and its `main.js`.
2. What a room asks of the engine: `kit.acts` (`part`/`parts` + `to`, `time`, `back`, `then`, `after`, `hide`, `show`, `says`, `sound`, `dust`, `frees`, `vial`, `hop`, `reach`) and, on `kit.moving`, `sway`, `spin`, `bob` and `waltz: [half width, half depth, turns a second, where to begin]`.
3. The hour's timer, the map with its fog of war, souls and clues, sound, saving, win and lose, the films' player.
4. In the main game: the grave of The Vile One, the portal, the lift, the assistant, the choice, and coming back.
5. The starting room and the seven vial rooms as `.glb` for the films. A second build in `vite.config.js`. Tests of every room. Measuring. Credits for the Metropolitan Museum's pictures and BodyParts3D (CC BY 4.0).
