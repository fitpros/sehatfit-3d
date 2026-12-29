<div align="center">

# SehatFit 3D · صحت فِٹ 3D

**Your personal fitness coach in the browser, with a 3D trainer that shows every exercise step by step.**

BMI · Diet plan · Daily log · Cardio test · 21 animated exercises · 6 languages

Created by **Engineer Imran** · **FitPros** ([@fitpros](https://github.com/fitpros))

[![Follow on Instagram](https://img.shields.io/badge/Instagram-%40fitfitpros-E4405F?logo=instagram&logoColor=white)](https://www.instagram.com/fitfitpros) [![GitHub](https://img.shields.io/badge/GitHub-%40fitpros-181717?logo=github&logoColor=white)](https://github.com/fitpros)

![SehatFit 3D exercises](preview-exercises.png)

</div>

---

## Why SehatFit 3D
Most fitness apps speak one language and show flat pictures. SehatFit 3D asks a few questions about you, builds your daily calories and meal plan, and then shows each exercise on a 3D human model you can turn around, slow down and follow step by step. It runs in any modern browser, on a phone or a computer, and can be installed like an app.

## Features
- **6 languages:** Urdu, English, Arabic, French, Turkish and Russian. Switch any time; the choice is saved. Urdu and Arabic read right to left.
- **3D exercise trainer:** 21 exercises on a 3D human model, with step-by-step cues that light up with the movement, common mistakes, slow motion, front and side view, drag to rotate, and an interval timer with sound.
- **Quick first-run setup:** name, sex, age, height, weight, goal and activity, then the plan is ready.
- **BMI and body calculators:** BMI with WHO and Asian cut-offs, BMR and TDEE, goal calories, protein and macros, water, body fat (US Navy), ideal weight, waist-to-height ratio, heart-rate zones and 1RM.
- **Daily diet plan:** meals sized to your calorie goal, "ate it" ticks, add your own food, steps and water.
- **Daily log:** weight, waist, cardio and strength records, a 7-day chart, CSV export, backup and restore.
- **Cardio fitness test:** Cooper 12-minute run and Rockport 1-mile walk, giving VO2max and a rating for your age and sex.
- **Workout planner:** A/B/C split rotation with progression from your own logged workouts.
- **Login and profiles:** sign up with name, email and password through Firebase. Each person sees only their own data.
- **Admin panel:** the owner sees every user in one table and can export it as CSV. A Google Sheet can stay in sync every hour.
- **Works offline:** installable on the home screen, and keeps working without internet after the first visit.

Results are estimates, not medical advice.

## Tech stack
| Part | What it uses |
|---|---|
| App | One static HTML page, plain JavaScript, no framework and no build tools |
| 3D | three.js r128 with a custom jointed human model and inverse kinematics |
| Accounts and data | Firebase Authentication (email and password) and Cloud Firestore |
| Security | Firestore rules: each user reads and writes only their own record |
| Users sheet | Google Apps Script that copies user summaries into Google Sheets |
| Offline and install | Web app manifest and a service worker |

## Run it
Open `index.html` in a browser. Without Firebase it works fully in local mode, with data kept on that device.

## Deploy on GitHub Pages
1. In the repository go to **Settings → Pages**.
2. Under **Build and deployment** choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the site is live at `https://<username>.github.io/<repo-name>/`.
4. Add that domain to Firebase's authorized domains (step 4 below).

## How data is stored
- **Online (Firebase):** when the page is on a real website and Firebase is set up, accounts use Firebase Authentication and each user's data is saved in Firestore at `users/{uid}`.
- **Local:** if Firebase isn't reachable, or the page is opened inside a preview frame, everything stays in the browser on that device.

The Firebase web config in `src/app.js` is public by design. What protects the data is the Firestore rules in `firebase/firestore.rules`: each user can read and write only their own record, and only the owner's verified email can read all records. The owner's email is set in `adminEmails` in `src/app.js` and in `firebase/firestore.rules`.

## Firebase setup (one time, in the Firebase console)
1. **Authentication → Get started → Sign-in method:** turn on **Email/Password**.
2. **Firestore Database → Create database:** choose production mode and a nearby location.
3. **Firestore Database → Rules:** paste `firebase/firestore.rules` and press **Publish**.
4. **Authentication → Settings → Authorized domains:** add the site's domain, for example `fitpros.github.io`.
5. Open the site, sign up with the owner's email, and open the verification email once. After that the admin button appears.

## Google Sheet of users
The sheet **SehatFit 3D – Users** has a **Users** tab (one row per user) and a **Summary** tab (totals and averages). To fill it automatically:

1. Open the sheet → **Extensions → Apps Script**.
2. Paste `tools/sheet-sync.gs` into `Code.gs`.
3. **Project Settings:** tick "Show appsscript.json", then replace that file with `tools/appsscript.json`.
4. Run `syncUsers` once and approve the prompt.
5. Run `installHourlyTrigger` once. The sheet then updates every hour, and a **SehatFit** menu lets you sync any time.

The script runs as the sheet's owner and reads Firestore with that Google sign-in, so no key or password is stored anywhere. That Google account must be an owner or editor of the Firebase project.

## Project structure
```
index.html              the built app (open this)
src/head.html           styles
src/body.html           layout
src/i18n.js             all text in six languages
src/data.js             foods and exercises
src/xl.js               formulas
src/gl.js               3D model and movements
src/app.js              app logic, accounts and sync
firebase/firestore.rules
tools/sheet-sync.gs     Google Sheet sync (Apps Script)
tools/appsscript.json
manifest.webmanifest, sw.js, icon.svg
build.sh                rebuilds index.html from src/
```

## Editing
`index.html` is built from the files in `src/`. After editing, run:

```
sh build.sh
```

3D uses three.js r128 from cdnjs, Firebase 10 from gstatic, and fonts from Google Fonts, so the first visit needs internet.

## Formula sources
- BMI categories: WHO; Asian cut-offs: WHO expert consultation, Lancet 2004.
- BMR: Mifflin MD, St Jeor ST et al., Am J Clin Nutr 1990.
- Body fat: Hodgdon & Beckett, US Navy, 1984.
- Ideal weight: Devine 1974; Robinson 1983.
- Max heart rate: Tanaka, Monahan & Seals, JACC 2001.
- 1RM: Epley 1985.
- VO2max: Cooper 1968 (12-minute run); Kline et al. 1987 (Rockport walk).
- Exercise calories: Compendium of Physical Activities (METs).

## Created by
**Engineer Imran** · **FitPros**

SehatFit 3D was created by Engineer Imran under the FitPros name: the idea, the features and the direction of the project are his.

<!-- ABOUT: short introduction from Engineer Imran goes here -->
_About Engineer Imran: coming soon._

**Follow**

[![Instagram](https://img.shields.io/badge/Instagram-%40fitfitpros-E4405F?logo=instagram&logoColor=white)](https://www.instagram.com/fitfitpros) [![GitHub](https://img.shields.io/badge/GitHub-%40fitpros-181717?logo=github&logoColor=white)](https://github.com/fitpros)
<!-- LINKS: other contact links go here -->

---

<div align="center">

Made by **Engineer Imran** · **FitPros** · © 2026 Engineer Imran

[![Instagram](https://img.shields.io/badge/Instagram-%40fitfitpros-E4405F?logo=instagram&logoColor=white)](https://www.instagram.com/fitfitpros) [![GitHub](https://img.shields.io/badge/GitHub-%40fitpros-181717?logo=github&logoColor=white)](https://github.com/fitpros)

</div>

## 3D characters
The male and female characters are built from MakeHuman assets (base mesh, targets, skeleton and weights), released as CC0 by the MakeHuman team (makehumancommunity.org). tools/build_mh.py turns them into models/female.bin and models/male.bin.
