# Santa's Trip Around the World

A 3D Christmas game. Double-click `index.html` to play. No internet or install needed.

## Game modes

- **Christmas Eve**: 20 houses before sunrise
- **Relaxed**: the same with no timer
- **Santa's Last Delivery**: first-person shooter. Mouse aims, click shoots, Shift runs, Space jumps, R reloads, 1 2 3 switch guns

## Controls

| Key | Flying | Inside a house |
| --- | --- | --- |
| W A S D or arrows | Drive and turn | Walk |
| Space / Q | Up / down | |
| Shift | Magic boost | Sneak |
| E | Go down the chimney | Place a present, eat cookies, leave |
| Esc or P | Pause | Pause |
| M | Music on or off | Music on or off |

On a phone or tablet you get a joystick and buttons.

## If it runs slowly

Open **Settings** and change **Graphics** to fast. **Show FPS** in the same menu shows the frame rate. On fast and smooth, the game also lowers its own detail when the frame rate drops.

## Graphics API

**Settings > Graphics API** switches between WebGL 2 and WebGPU while you play. Browsers do not let a web page open Vulkan directly, but they run WebGPU on top of it on Android and Linux. Windows normally uses DirectX 12 and Apple devices use Metal. WebGPU needs an https page (like Vercel) and a recent browser.

## Files

- `index.html` - the page, menus and on-screen display
- `style.css` - how the menus and display look
- `engine.js` - the 3D engine and the WebGL 2 renderer
- `webgpu.js` - the WebGPU renderer
- `models.js` - Santa, reindeer, sleigh, trees and houses
- `world.js` - the planet, its places and where the houses are
- `house.js` - rooms, furniture, sneaking and presents
- `lastdelivery.js` - the Santa's Last Delivery shooter mode (guns, thieves and waves are at the top)
- `blood.js` - cartoon blood for the shooter mode (turn it on or off in Settings)
- `vulkan.js` - the link to the Vulkan website (`VULKAN_SITE`) and the page that builds the Windows download
- `audio.js` - music and sound effects
- `input.js` - keyboard and touch controls
- `game.js` - rules, timer, score, camera and saving

## Easy things to change

- `NIGHT` at the top of `game.js`: how long the night lasts, in seconds
- `BAG` at the top of `game.js`: how many presents fit in the bag
- `REGIONS` at the top of `world.js`: house names, positions, colours and presents wanted
- `ROOMS` at the top of `house.js`: where the furniture goes
