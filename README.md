# SehatFit 3D (صحت فِٹ 3D)

A fitness tool with a 3D animated trainer, in six languages. One static page, no build tools, works on phones and computers.

![3D exercises](preview-exercises.png)

## Languages
Urdu, English, Arabic, French, Turkish and Russian. Pick one on the first screen or from the header at any time; the choice is saved. Urdu and Arabic use right-to-left layout, the rest left-to-right.

## What's inside
- **First-run setup:** asks language, name, sex, age, height, weight, goal and activity, then builds the plan.
- **Dashboard:** BMI gauge, daily calories, protein and water, today's meals and steps, weight trend, 7-day chart, checklist, live 3D trainer.
- **Diet:** a daily meal plan sized to your calorie goal, "ate it" ticks, add your own food, daily record table with calories in and out.
- **Calculators:** BMI (WHO and Asian cut-offs), BMR and TDEE (Mifflin–St Jeor), goal calories, protein and macros, water, body fat (US Navy), ideal weight, waist-to-height, weight goal and milestones, heart-rate zones (Tanaka), 1RM (Epley).
- **Cardio fitness test:** Cooper 12-minute run and Rockport 1-mile walk, with VO2max and a rating by age and sex.
- **Exercises:** 21 exercises with a 3D human model, step-by-step cues that light up with the movement, common mistakes, slow motion, front and side view, drag to rotate, interval timer with sound.
- **Planner:** A/B/C split rotation and progression from your own logged workouts.
- **Records:** weight, waist, cardio and strength logs, CSV export, backup and restore.
- **Accounts:** sign up with name, email and password. Each person sees only their own data.
- **Admin panel:** the owner (fitfitpros@gmail.com) sees all users in a table and can export it as CSV.
- **Installable:** works as a phone app (Add to Home screen) and keeps working offline after the first visit.

Results are estimates, not medical advice.

## How data is stored
- **Online (Firebase):** when the page is on a real website (for example GitHub Pages) and Firebase is set up, accounts use Firebase Authentication and each user's data is saved in Firestore at `users/{uid}`.
- **Local:** if Firebase isn't reachable, or the page is opened inside a preview frame, everything stays in the browser on that device.

The Firebase web config in `src/app.js` is public by design. What protects the data is the Firestore rules in `firebase/firestore.rules`: each user can read and write only their own record, and only the owner's verified email can read all records.

## Firebase setup (one time, in the Firebase console)
1. **Authentication → Get started → Sign-in method:** turn on **Email/Password**.
2. **Firestore Database → Create database:** choose production mode and a nearby location.
3. **Firestore Database → Rules:** paste `firebase/firestore.rules` and press **Publish**.
4. **Authentication → Settings → Authorized domains:** add the site's domain, for example `fitpros.github.io`.
5. Open the site, sign up with fitfitpros@gmail.com, and open the verification email once. After that the admin button appears.

## Google Sheet of users
The sheet **SehatFit 3D – Users** has a **Users** tab (one row per user) and a **Summary** tab (totals and averages). To fill it automatically:

1. Open the sheet → **Extensions → Apps Script**.
2. Paste `tools/sheet-sync.gs` into `Code.gs`.
3. **Project Settings:** tick "Show appsscript.json", then replace that file with `tools/appsscript.json`.
4. Run `syncUsers` once and approve the prompt.
5. Run `installHourlyTrigger` once. The sheet then updates every hour, and a **SehatFit** menu lets you sync any time.

The script runs as you and reads Firestore with your own Google sign-in, so no key or password is stored anywhere. Your Google account must be an owner or editor of the Firebase project.

## Put it on GitHub Pages
1. In the repository go to **Settings → Pages**.
2. Under **Build and deployment** choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the site is live at `https://<username>.github.io/<repo-name>/`.
4. Add that domain to Firebase's authorized domains (step 4 above).

## Editing
`index.html` is built from the files in `src/`. After editing, run:

```
sh build.sh
```

Files: `head.html` (styles), `body.html` (layout), `i18n.js` (all text in six languages), `data.js` (foods, exercises), `xl.js` (formulas), `gl.js` (3D model and movements), `app.js` (app logic, accounts, sync).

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
