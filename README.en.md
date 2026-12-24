# MEOWVERSE 🐾

[繁體中文](README.md) · **English**

A free card-collecting game made from photos of our own cats. It runs in any browser, on phones and computers.

**[Play now →](https://yuzetsai.github.io/catcard/)**

## About

Turn everyday cat photos into a collectible card set: look after your cat, finish daily tasks to earn pack tickets, open packs to collect every cute moment, then form a team of three and fight in Meow Battle. Finish a short story adventure to adopt a kitten of your own, which lives on the home page, shares your daily tasks and boosts your team in battle.

- **126 cards** in five series (VOL.01 to VOL.05), with four rarities (N / R / SR / SSR) and secret cards (SEC).
- **Pure web game**: no backend, no accounts, no AI API calls, no paid draws.
- **Progress is stored in your own browser**. Move it between devices with a save code, or optionally sign in with Google to sync it to the cloud.

## How to play

**Earn tickets**
- Finish the three daily tasks (feed and water, clean the litter box, play for 10 minutes) for 1 ticket each.
- Finish all three tasks for a bonus ticket and a growing care streak.
- Win the Fish Memory game, hit the cat toy 8 times in 10 seconds, win a Meow Battle, or beat a boss for 1 ticket each. These share 3 rewards per day.
- Daily tasks reset at midnight Taiwan time (Asia/Taipei).

**Open packs and collect**
- New players start with 3 tickets. One ticket opens one pack of 3 cards: swipe right to tear it, then flip the cards.
- Your album only shows cards you have found. Duplicates add to a counter, and every 5 spare copies can be traded for 1 ticket (one copy of each card is always kept).
- Achievement badges sit above the album. Each card has a one-line story, a type and skills, and cards you own can be shared.

**Story adventure and companions**
- The *Adventure* tab has an 8-scene story, "A Meow in the Rainy Night", with 3 choices per scene. Your leaning (brave, calm, curious, gentle, playful) decides which of 5 kittens you meet, so there are 5 endings.
- You name the kitten when you adopt it. It lives on the home page and your daily tasks use its name.
- Each kitten gives a different battle bonus. One companion goes into battle at a time, and you can replay the story to meet the others.

**The window at home**
- Your companion's photo fills the home screen as a window scene. Light, weather and holiday lights follow Taiwan time and season.
- Stroke or tap the cat; each spot gets its own reaction. Daily tasks and the first stroke of the day grow your bond. It only ever grows and never affects battle strength.
- Pick three favourite cards for "My Top Three".

**Meow Battle (3 v 3)**
- Pick 3 cards in the Battle arena. If you do not have enough, teammates are lent to you. The computer's team matches the rarity of yours.
- **3D arena:** the cats are cut out of their photos and jump out of their cards to fight. Phones without 3D support, or with "reduce motion" on, get a flat arena automatically.
- **Timing:** tap when the ring meets the line. A perfect hit deals ×1.3 damage and a perfect dodge halves what you take. The timing button switches to automatic.
- **Read the cat:** before acting, the opponent shows a tell and the expected damage. Attack, curl up into a loaf to guard, swap cats, or use a skill.
- **Type triangle:** ⚡ Naughty beats 💤 Lazy, 💤 Lazy beats 💗 Cute, 💗 Cute beats ⚡ Naughty. An advantage deals ×1.5 damage and a disadvantage ×0.7.
- **Stats:** Mood (health), Cuteness (attack) and Fluff Shield (defense), set by rarity. A cat whose mood hits zero simply "doesn't want to play any more".
- **Skills:** every card has *Meow Punch* and *Loaf Up*, plus skills from its type's shared pool: 1 for N, 2 for R, 3 for SR and above. SSR and secret cards also have one exclusive skill ★.
- **Family Photo finisher:** hitting, blocking and using the right type fill the bond bar. A full bar unleashes a finisher that depends on your team's types.

**Household bosses**
- All three cats fight together against the Vacuum Overlord, the Bath Monster and Count Clipper. The boss marks its targets first; give each cat an order, trade two places if you like, then go all at once.
- An angry boss charges a big attack. Deal enough damage together to interrupt it.

- **Friend battle:** copy your team code (like `MEOW-13-50-2-6`) or an invite link and send it to a friend. They paste the code or open the link to challenge your team, played by the computer. Friendly matches give no reward and no win count.

Everything runs in the browser. Clearing browser data clears progress, and each browser, device and domain keeps its own save. To switch devices, either press **Copy save code** in the page footer and paste it with **Restore save** on the new device, or press **Sign in with Google** on both and your progress is merged automatically. Signing in is optional; the whole game works without it.

## Changelog

### v6.0 · They jumped out of their cards (2026-12-24)
- Battles and bosses are now a real **3D scene** (Three.js, downloaded only when a battle starts) with lighting, reflections, camera work and music. Each type attacks in its own way.
- Every cat was **cut out of its photo**. It leaps out of its card in battle and pops out of the frame in the card detail.
- Added **timing** for attacks and dodges, with an automatic mode.
- Added 7 VOL.05 cards (#120–#126), 126 cards in total.
- Fixed the guard effect of some exclusive skills, which did nothing in v5.0.

### v5.0 · A cat you can touch, a battle you can read (2026-12-24)
- **Home** is now a window scene with your companion: stroking, bond levels, light and weather by time and season, greetings based on what you did, and three showcase cards you choose.
- **Pack opening** rebuilt: tear it yourself, real card flips, a show for rare cards, and a skip button.
- **Feel:** cards tilt with your finger or phone and the foil follows; sound (can be muted), vibration, particles and screen shake. "Reduce motion" is respected.
- **Battle** rebuilt: a 3D-style arena, opponent tells, guarding, swapping and the Family Photo finisher.
- Added **boss fights** and three badges.
- New players start with 3 tickets, and missing teammates are lent, so an invited friend can play at once.
- The album uses thumbnails (about 19 MB down to 4 MB), and shared links show a preview picture.
- Fixed Milk Kitten being matched against opponents that were too strong.

### v4.3 · Save safety (2026-12-24)
- Fixed a dropped connection during sign-in letting empty progress overwrite the cloud save. Every upload now reads the cloud first, and writes nothing if it cannot.
- Two devices now merge what each one added, so spent tickets stay spent and separate earnings all count.
- Several open tabs keep each other up to date; an old tab no longer undoes newer progress.
- Signing in with another account on the same device keeps the two accounts' progress separate.
- Closing the battle window right after winning no longer loses the win and its reward.
- Added an automatic multi-device sync test; a failing test stops the deployment.

### v4.2 · Limited gift card "Milk Kitten" (2026-10-29)
- Added the limited gift card **#119 Milk Kitten** (secret rarity): every player receives it automatically on opening the game, with no drawing or tasks needed.
- Stats match an R card, plus one exclusive skill, "Milky Cuddle".
- A prominent gift pop-up with a note from the developer announces it, at most once per visit and at most 5 times in total.
- Gift cards never appear in packs and do not trigger the "found a secret card" badge.
- The update pop-up is now v4.2 and waits for the gift pop-up to close.

### v4.1 · Google sign-in and cloud sync (2026-10-27)
- Added optional **Google sign-in sync**: progress is saved to the cloud and follows you to other devices.
- On first sign-in, this browser's progress is merged with the cloud: every card and number takes the larger side. (Later merges were rewritten in v4.3.)
- Only game progress is stored. Without signing in everything works as before, and save codes still work.
- Added an **update pop-up**: shown once per version to returning players with the highlights and a "note from the developer". New players are not interrupted, and the footer's "Update notes" button reopens it.

### v4.0 · Story adventure and companion kittens (2026-10-27)
- Added the **story adventure** "A Meow in the Rainy Night": 8 scenes, 3 choices each, 5 endings. Adopt a kitten and name it yourself.
- Added 5 companion kittens, each with a different battle bonus: +1 cuteness, +1 shield, +3 mood, +2 healing, or ×1.65 type-advantage damage.
- Your companion appears on the home page, and daily tasks and the mood line use its name.
- Added 24 VOL.04 cards (#95–#118), 118 cards in total.
- Added the "Meant to Be" and "One Big Family" badges.
- Saves now include companions (older saves keep working), and save codes support Chinese names.

### v3.1 · Team codes (2026-10-26)
- Added team codes and invite links so friends can battle your team.
- Codes include a checksum; friendly matches give no tickets or wins, so they cannot be used to farm rewards.

### v3.0 · VOL.03 and Meow Battle (2026-10-26)
- Added **Meow Battle**: 3v3 turn-based fights, a three-way type triangle, a 30-skill shared pool, and exclusive skills for SSR and secret cards.
- Added 28 VOL.03 cards (#67–#94), 94 cards in total.
- Every card now has a type (Cute / Lazy / Naughty); the card detail shows type, stats and skills.
- Winning a battle earns a ticket, sharing the 3 daily rewards with the mini-games.
- Added the "First Victory" and "Cat Warrior" badges. Wins and team are saved; older saves keep working.

### v2.0 · VOL.02 and new features (2026-10-26)
- Added 26 VOL.02 cards (#41–#66) and a series label on each card.
- Added a one-line story for every card.
- Added save-code export and restore for moving progress between devices.
- Added card sharing, a daily mood and care streak, and a bonus ticket for finishing all three tasks.
- Added the cat-toy reaction game, sharing the 3 daily rewards with Fish Memory.
- Added duplicate-card trading and 8 achievement badges.
- Fixed the GitHub Pages setup; every push to `main` now publishes automatically.

### v1.0 · First release (2026-10-25)
- 40 VOL.01 cards: N, R, SR, SSR and secret cards.
- Daily tasks for tickets, the Fish Memory game, a pack-opening animation and an album.
- Progress stored in the browser, deployed on GitHub Pages.

## Run locally

Requires Python 3. From the project folder:

```sh
python3 -m http.server 8000 --directory site
```

Then open http://localhost:8000.

## Update and publish

The game source lives in `site/`. There is nothing to install or build.

For the first deployment, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. After that, every push to `main` runs the checks and publishes to GitHub Pages.

```sh
for f in app battle boss engine fx gift home story version; do node --check site/$f.js; done
for f in arena3d cloud merge; do node --input-type=module --check < site/$f.js; done
node scripts/validate.mjs
node scripts/test-sync.mjs
node scripts/test-battle.mjs
git add site README.md README.en.md scripts .github
git commit -m "Update cat cards"
git push origin main
```

### Adding cards

Put the image in `site/assets/`, add an entry to `site/cards.json`, then run `python3 scripts/make-thumbs.py` (thumbnail, needs Pillow) and `python3 scripts/make-cutouts.py` (cut-out, needs macOS 14+, Pillow and numpy). Keep the `id` of existing cards so players' collections stay matched. The number of everyday cards is counted automatically.

| Field | Required | Notes |
|---|---|---|
| `id`, `name`, `rarity`, `image` | yes | Card number, name, rarity (N / R / SR / SSR / SEC), image under `assets/` |
| `type` | yes | Battle type: `萌` (Cute), `懶` (Lazy) or `皮` (Naughty) |
| `ex` | SSR and SEC | Exclusive skill, e.g. `{"n":"鼻尖碰碰","hit":18,"pierce":true}` (guarding is `"guard":1`); fields are described at the top of `site/engine.js` |
| `cut` | generated | Where the cut-out cat sits in the photo, written by `make-cutouts.py` |
| `story` | optional | One-line story shown in the card detail |
| `series` | optional | The VOL number on the card face; defaults to VOL.01 |
| `base` | optional | Rarity whose battle stats and skill count the card uses (e.g. `"R"` for a secret card with R stats) |
| `gift` | optional | `true` makes a limited gift card: given to every player automatically, never in packs, with a gift pop-up |
| `giftNote` | gift cards, optional | The developer's note shown in the gift pop-up |

`node scripts/validate.mjs` checks the required fields and that every image exists. A failing check stops the deployment.

### Releasing a new version

Edit `UPDATE` at the top of `site/version.js` (`version`, `date`, `title`, `items`, `note`). Returning players see the pop-up once the next time they open the game. `note` is the developer's note; replace it with your own words.

### Cloud sync setup (Firebase)

Cloud sync uses Firebase Authentication (Google sign-in) and Firestore. The web config in `site/cloud.js` is public by design; data is protected by Firestore rules so each user can only read and write their own save. The Firestore **Rules** tab should be:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /saves/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['data', 'updatedAt'])
        && request.resource.data.data is string
        && request.resource.data.data.size() < 20000
        && request.resource.data.updatedAt is number;
      allow delete: if false;
    }
  }
}
```

Also add the site's domain under Authentication → Settings → Authorized domains. It is recommended to restrict the API key to the site's domain (HTTP referrers) in the Google Cloud console.

## Project layout

- `site/index.html`: the game page
- `site/style.css`: styling and holographic card effects
- `site/app.js`: packs, tasks, mini-games, badges and saving
- `site/home.js`: home window scene, stroking, bond and showcase cards
- `site/fx.js`: sound, vibration, particles and card tilt
- `site/play.css`: styles for the window, packs and arena
- `site/story.js`: story adventure (script, the 5 companion kittens and their bonuses)
- `site/engine.js`: rules, skills and stats for battles and bosses
- `site/arena3d.js`: the 3D stage (scene, cats, camera and move effects)
- `site/battle.js`: 3 v 3 battle flow, timing, team picker and team codes
- `site/boss.js`: boss fights
- `site/cloud.js`: Google sign-in and cloud sync (Firebase)
- `site/merge.js`: rules for merging two saves
- `scripts/test-sync.mjs`: multi-device sync test (nothing to install)
- `scripts/test-battle.mjs`: plays thousands of fights to check balance
- `scripts/make-thumbs.py`: makes card thumbnails
- `scripts/make-cutouts.py`, `scripts/cutout.swift`: cut the cats out of their photos
- `site/version.js`: update pop-up (version number, highlights and the developer's note)
- `site/gift.js`: automatic delivery of limited gift cards and the gift pop-up
- `site/cards.json`: card data
- `site/assets/`: cat photos
- `scripts/validate.mjs`: card and asset checks
- `.github/workflows/pages.yml`: automatic checks and publishing

## License

Released under the [MIT License](LICENSE).
