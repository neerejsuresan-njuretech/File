# True City: The Mirror World

A living Kerala in the browser, by Njure Entertainments. This folder is the whole game: the files players load and the small server that connects them.

| Folder | What it is |
| --- | --- |
| `public/` | The game. No build step. |
| `public/js/config.js` | Settings: Google Street View key, Mapillary token, starting town |
| `public/js/host.js` | Connects the game to the server below |
| `src/worker.js` | The server: live players, chat, shop fronts, townspeople's typed replies |
| `wrangler.jsonc` | Cloudflare settings, including the address play.njuregroup.in |

## Put it online

1. Sign in to the Cloudflare account that holds **njuregroup.in**.
2. Open **Workers & Pages**, then **Create application**, and import this GitHub repository.
3. Keep the name `true-city`, leave the build command empty, keep the deploy command `npx wrangler deploy`, and deploy.

The first deploy creates the player database, turns on the AI replies and attaches **play.njuregroup.in**. The certificate can take a few minutes. After that, every change pushed to this repository goes online by itself.

If only the address step fails, open the `true-city` Worker, then **Settings**, **Domains & Routes**, **Add**, **Custom Domain**, and enter `play.njuregroup.in`.

## Limits on Cloudflare's free plan

- 100,000 server requests a day. Players' live messages count at 20 to 1, which allows roughly 65 hours of busy shared play a day, added up over everybody. Playing alone uses almost none.
- 10,000 AI units a day, roughly 900 typed replies from townspeople.

When a daily limit is used up the game keeps working: players carry on alone, and townspeople use the replies written into the game. The limits reset at midnight UTC.

## Good to know

- One world, up to 120 players online at once (`MAX_PLAYERS` in `src/worker.js`).
- Money, homes and businesses are saved in each player's own browser. Only shop fronts are stored on the server.
- Chat is open to anyone. Links, mail addresses and phone numbers are removed by the server, and players can mute each other.
- Money in the game is not real. Player progress is kept by the browser and can be edited by a determined player, so do not attach real prizes to it.
- Weather comes from Open-Meteo, which is free for non-commercial use only. Take one of their plans if the game starts to earn money.

## Try it on a computer

`npm install`, then `npm run dev`, then open the address it prints. AI replies only work once it is deployed.

Third-party licences are in `public/lib/`. Street photos are credited inside the game.
