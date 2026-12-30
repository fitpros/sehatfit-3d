<div align="center">

<img src="icon.svg" width="112" alt="SehatFit 3D logo">

# SehatFit 3D · صحت فِٹ 3D

### Your free fitness coach, with a real-looking 3D trainer that shows every exercise step by step

[![Open SehatFit 3D](https://img.shields.io/badge/Open%20the%20app-fitpros.github.io%2Fsehatfit--3d-ff6b1a?style=for-the-badge&logo=googlechrome&logoColor=white)](https://fitpros.github.io/sehatfit-3d/)

[![Instagram @fitfitpros](https://img.shields.io/badge/Instagram-%40fitfitpros-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/fitfitpros)
[![GitHub @fitpros](https://img.shields.io/badge/GitHub-%40fitpros-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/fitpros)

![Free to use](https://img.shields.io/badge/Free%20to%20use-yes-2ea44f)
![Languages](https://img.shields.io/badge/Languages-6-0b7285)
![Exercises](https://img.shields.io/badge/3D%20exercises-25-ff6b1a)
![Works offline](https://img.shields.io/badge/Works%20offline-yes-1f3a5f)

**Developed by FitPros and Engineer Imran, for fitness. Free to use.**

</div>

---

<div align="center">

![SehatFit 3D trainer: dumbbell curl, squat, push-up and lateral raise](docs/screens/exercises-3d.png)

</div>

## What is SehatFit 3D?

SehatFit 3D is a free fitness web app for anyone who wants to lose fat, get stronger or simply move more. It asks a few questions about you, works out your daily calories and protein, plans your meals, and then shows each exercise on a real-looking 3D male or female trainer that you can turn around, slow down and follow, rep by rep.

It runs in any modern browser on a phone or a computer, can be installed on the home screen like an app, and keeps working without internet after the first visit. An Android app is on the way.

> **اردو میں:** صحت فِٹ 3D ایک مفت fitness app ہے۔ یہ آپ کی calories، diet plan، وزن کا graph اور 25 exercises کو 3D trainer کے ساتھ قدم بہ قدم دکھاتی ہے۔

## Features

### 🏋️ 3D exercise trainer
- **25 exercises** for chest, back, shoulders, arms, legs, core and cardio machines (treadmill, stationary bike, elliptical).
- **Real-looking male and female trainers** with hair, gym clothes and correct form: a full-fist grip on dumbbells, safe hand placement on dips and push-ups.
- **Muscles light up** as they work, with step-by-step cues, common mistakes, slow motion, front and side view, drag to rotate, and an interval timer with sound.

### 🍛 Food log that understands desi food
- **Just type what you ate**, for example `4 anday, 2 roti, chai aur chicken karahi 1 plate`, and get calories, protein, carbs and fat in one go.
- Understands English, Roman Urdu and Urdu words for about 85 foods, including roti, paratha, daal, biryani, karahi and lassi.
- Shows your **daily deficit or surplus** against your calorie goal, plus water and steps.

<div align="center">
<img src="docs/screens/food-log.jpg" width="300" alt="Food log: type a meal and get calories, protein, carbs and fat">
</div>

### ⚖️ Weight journey
- A clean **weight chart** with your target line (decimals like 82.4 kg are fine).
- **Your 3D body changes with your weight:** tap any point to see yourself at that weight, or press **Play my journey** to watch the change from your first entry to today.

<div align="center">
<img src="docs/screens/weight-chart.jpg" width="300" alt="Weight chart with target line">
<img src="docs/screens/weight-journey.png" width="440" alt="The 3D body at 84 kg, 81.2 kg and the 70 kg target">
</div>

### 📊 Calculators and plans
- **BMI** with WHO and Asian cut-offs, BMR and TDEE, goal calories, protein and macros, water, body fat (US Navy), ideal weight, waist-to-height ratio, heart-rate zones and 1RM.
- **Daily diet plan** sized to your calorie goal, with two options per meal.
- **48-day plan**, daily checklist, workout planner (A/B/C split) and a **cardio fitness test** (Cooper 12-minute run or Rockport 1-mile walk) that gives your VO2max.

### ⏰ Daily reminders and ⌚ watch guide
- Reminders to **drink water**, **work out** and **weigh yourself**. On the website they show while SehatFit is open; in the Android app they come even when the app is closed.
- **Step-by-step guide to connect your smartwatch** (Samsung, Wear OS, Fitbit, Huawei, Xiaomi/Amazfit, Garmin) through Android Health Connect.

### 🌍 Six languages
Urdu, English, Arabic, French, Turkish and Russian. Urdu and Arabic read right to left.

### 🔒 Your data stays yours
- Sign up with name, email and password, or keep everything only on your own device.
- **Each account is private.** The app shows each person only their own data, and the database rules (`firebase/firestore.rules`) let each user read and write only their own record.
- Only the data the app needs is kept, and you can delete your profile and all its data at any time.

> Results are estimates from well-known formulas, not medical advice. With any illness, plan exercise and diet with your doctor.

## How to use it

1. Open **[fitpros.github.io/sehatfit-3d](https://fitpros.github.io/sehatfit-3d/)** on your phone or computer.
2. Press **Create a new profile** (or **Log in** if you already have one) and answer a few questions.
3. Your calories, diet plan and today's exercise are ready. Tap **See this exercise** to follow the 3D trainer.
4. On a phone, use the browser's **Add to Home screen** to install it like an app.

## Tech stack

| Part | What it uses |
|---|---|
| App | One static HTML page, plain JavaScript, no framework |
| 3D | three.js r128, skinned human models built from MakeHuman (CC0), custom poses and inverse kinematics |
| Accounts and data | Firebase Authentication and Cloud Firestore |
| Security | Firestore rules: each user reads and writes only their own record |
| Offline and install | Web app manifest and a service worker |
| Phone app | Capacitor (Android), Health Connect, local notifications |

## For developers

<details>
<summary><b>Run, edit and deploy</b></summary>

**Run:** open `index.html` in a browser. Without Firebase it works fully in local mode, with data kept on that device.

**Edit:** `index.html` is built from the files in `src/`. After editing, run:

```
sh build.sh
```

**Deploy on GitHub Pages:** Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. Then add the site's domain to Firebase's authorized domains.

**Project structure**
```
index.html              the built app (open this)
src/head.html           styles
src/body.html           layout
src/i18n.js             all text in six languages
src/data.js             foods and exercises
src/food.js             free-text food reader (English, Roman Urdu, Urdu)
src/xl.js               formulas
src/gl.js               3D scene, equipment and movements
src/human.js            3D male and female characters
src/app.js              app logic, accounts and sync
models/                 character models (built by tools/build_mh.py)
firebase/firestore.rules
tools/                  Google Sheet sync and model builder
docs/screens/           pictures used in this README
manifest.webmanifest, sw.js, icon.svg, build.sh
```
</details>

<details>
<summary><b>Firebase setup (one time)</b></summary>

1. **Authentication → Sign-in method:** turn on **Email/Password**.
2. **Firestore Database → Create database** in production mode.
3. **Firestore Database → Rules:** paste `firebase/firestore.rules` and press **Publish**.
4. **Authentication → Settings → Authorized domains:** add the site's domain, for example `fitpros.github.io`.

The Firebase web config in `src/app.js` is public by design. What protects the data is the Firestore rules: each user can read and write only their own record, and only the owner's verified email can read all records (for the admin panel).
</details>

<details>
<summary><b>Google Sheet of users</b></summary>

1. Open the sheet → **Extensions → Apps Script** and paste `tools/sheet-sync.gs`.
2. In Project Settings, show `appsscript.json` and replace it with `tools/appsscript.json`.
3. Run `syncUsers` once, then `installHourlyTrigger` once.

The script runs as the sheet's owner, so no key or password is stored anywhere.
</details>

<details>
<summary><b>Formula sources</b></summary>

- BMI categories: WHO; Asian cut-offs: WHO expert consultation, Lancet 2004.
- BMR: Mifflin MD, St Jeor ST et al., Am J Clin Nutr 1990.
- Body fat: Hodgdon & Beckett, US Navy, 1984.
- Ideal weight: Devine 1974; Robinson 1983.
- Max heart rate: Tanaka, Monahan & Seals, JACC 2001.
- 1RM: Epley 1985.
- VO2max: Cooper 1968 (12-minute run); Kline et al. 1987 (Rockport walk).
- Exercise calories: Compendium of Physical Activities (METs).
- Food values: typical home-cooked portions; home cooking varies.
</details>

## Credits

- **3D characters:** built from MakeHuman assets (base mesh, targets, skeleton and weights), released as CC0 by the MakeHuman team (makehumancommunity.org).
- **3D engine:** three.js (MIT licence).

---

<div align="center">

### Developed by FitPros and Engineer Imran

Made for fitness, and free to use.
Follow for daily workouts, healthy desi meals and app updates:

[![Instagram @fitfitpros](https://img.shields.io/badge/Follow%20on%20Instagram-%40fitfitpros-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/fitfitpros)

© 2026 FitPros

</div>
