# True City: The Mirror World

A living Kerala in the browser, by Njure Entertainments. This folder is the whole game: the files players load and the small server that connects them.

| Folder | What it is |
| --- | --- |
| `public/` | The game. No build step. |
| `public/js/config.js` | Settings: Google Street View key, Mapillary token, starting town |
| `public/js/bazaar.js`, `landmarks.js` | The market district and the real names of public places in each town |
| `public/js/inside.js`, `goods.js` | Rooms inside buildings, and what every shop sells |
| `public/js/crash.js` | Collisions, dents, tipping, fire, repairs |
| `public/js/host.js` | Connects the game to the server below |
| `src/worker.js` | The server: live players, chat, shop fronts, townspeople's typed replies |
| `wrangler.jsonc` | Cloudflare settings, including the address play.njuregroup.in |

## Put it online

Every change pushed to `main` is deployed by `.github/workflows/deploy.yml`. It needs two repository secrets, added under **Settings**, **Secrets and variables**, **Actions**:

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A Cloudflare API token made from the **Edit Cloudflare Workers** template, limited to the account and to njuregroup.in |
| `CLOUDFLARE_ACCOUNT_ID` | The ID of the Cloudflare account that holds njuregroup.in |

Never put the token in a file, a chat or an issue. To deploy without a change, open **Actions**, pick the workflow and choose **Run workflow**.

The first deploy creates the player database, turns on the AI replies and attaches **play.njuregroup.in**.

## The shop

`public/js/store-items.js` holds every item and price; the game, the server and the page `/shop/` all read it. Buyers pay on a Razorpay **payment page** at `https://pages.razorpay.com/truecity`. Razorpay then calls the server (`src/shop.js`), which unlocks the item for that account. Until the secret below is set, the shop shows no prices to pay.

**Paying inside the game (optional).** When `play.njuregroup.in` is approved in Razorpay under Account & Settings > Websites & API keys, generate a live API key there and add two more Cloudflare secrets: `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Razorpay's window then opens over the game with the price fixed by the server. If the keys are missing, or Razorpay does not answer, the payment page is used. Add the keys only after the website is approved. Pictures of the items are in `public/shop/pic/`; drawn signs are in `public/js/store-art.js`.

1. In Razorpay, create a payment page with the address **truecity**. Give it one price field named **Amount**, of the kind where the customer decides the amount (minimum ₹1), and one required text field named **True City code**. The game fills both in through the link, so do not rename them.
2. In Razorpay, Account & Settings, Webhooks: add `https://play.njuregroup.in/api/razorpay` with the events `payment.captured` and `refund.processed`, and a secret of your choice.
3. In Cloudflare, Workers, **true-city**, Settings, Variables and Secrets: add the same value as a **Secret** named `RAZORPAY_WEBHOOK_SECRET`. Never put it in this repository or in a chat. If the page has another address, add it as a secret named `RAZORPAY_PAGE`.

An item unlocks when the payments for its code cover its price. A refund in Razorpay takes it back by itself.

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

Voices in `public/voice/` are made by `tools/lines.mjs` and `tools/voices.py` with Piper: Malayalam from the Indic TTS corpus (IIT Madras), English from VCTK (University of Edinburgh, CC BY 4.0). After changing what people say, make them again.

Third-party licences are in `public/lib/`. Street photos are credited inside the game.


Human movement: recordings from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), created with funding from NSF EIA-0196217; BVH conversion by Bruce Hahne (cgspeed.com). Cut into loops by tools/motion/cap.js.

Scanned and photo-textured furniture, public domain from Poly Haven, packed by fitout-assets:
- sofa.two-seat: Kirill Sannikov, https://polyhaven.com/a/sofa_02 (CC0)
- chair.arm-classic: Kirill Sannikov, https://polyhaven.com/a/ArmChair_01 (CC0)
- chair.dining: James Ray Cock, https://polyhaven.com/a/dining_chair_02 (CC0)
- table.coffee-rect: Amin, https://polyhaven.com/a/modern_coffee_table_01 (CC0)
- plant.floor-02: Rico Cilliers, https://polyhaven.com/a/potted_plant_02 (CC0)
- plant.floor-tall: Rico Cilliers, https://polyhaven.com/a/potted_plant_01 (CC0)
- plant.table: James Ray Cock, https://polyhaven.com/a/potted_plant_04 (CC0)
- decor.books: John Malcolm, https://polyhaven.com/a/book_encyclopedia_set_01 (CC0)
- decor.vase-brass: Rico Cilliers, https://polyhaven.com/a/brass_vase_01 (CC0)
- decor.vase-ceramic: James Ray Cock, https://polyhaven.com/a/ceramic_vase_01 (CC0)
- art.frame-portrait: James Ray Cock, https://polyhaven.com/a/hanging_picture_frame_01 (CC0)
- art.frame-small: James Ray Cock, https://polyhaven.com/a/hanging_picture_frame_03 (CC0)
- bench.painted: Kirill Sannikov, https://polyhaven.com/a/painted_wooden_bench (CC0)
- table.side-tall: James Ray Cock, https://polyhaven.com/a/side_table_tall_01 (CC0)

Building fittings (air conditioners, tanks, dishes, grilles, meters) modelled with Sculta, github.com/wrong-nebula/sculta, from tools/sculta.

## The finish everything has to meet

Set by the owner on 30 December 2026. New work and old work alike.

**Vehicles**
- Bodies are one closed skin lofted from curves (`loft.js`, `coachwork.js`), never boxes stuck together. Panel gaps, lamps with lenses, mirrors, wipers, plates, tyre tread, a cabin you can see into.
- Paint has a clear coat and reflects the sky; chrome, rubber, glass and lamps each have their own surface. Lamps and neon glow at night.
- Liveries are our own drawings in `livery.js`. No real operator, maker, film or character art, and no readable real number plates.
- Three versions by distance: about 45,000 triangles beside you, 5,000 to 7,000 far away.

**Picture**
- Clear air, vivid colour, crisp edges. Haze only from real weather, hills or water.

**People and motion**
- Weight in every move: feet stay where they land, heads and shoulders lag, clothes and hair vary from person to person.

**Before it goes online**
- Look at it by day and by night in the game, not only on its own. Drive it, crash it, run the missions, and compare the frame time with the last release.
