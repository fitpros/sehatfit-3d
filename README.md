# SehatFit 3D (صحت فِٹ 3D)

Urdu-first fitness tool with a 3D animated trainer. One static page, no build step, works on Android phones.

![3D exercises](preview-exercises.png)

## What's inside
- **Dashboard (ڈیش بورڈ):** BMI gauge, daily calories, protein and water, weight trend, 48-day plan ring, weekly exercise minutes, waist-to-height, today's checklist, live 3D trainer.
- **Calculators (کیلکولیٹر):** BMI (WHO + Asian cut-offs), BMR and TDEE (Mifflin–St Jeor), goal calories, protein and macros, water, body fat (US Navy), ideal weight (Devine, Robinson), waist-to-height ratio, weight goal and 5%/10% milestones, heart-rate zones (Tanaka), 1RM (Epley).
- **Exercises (ورزشیں):** 21 exercises with 3D animation, search, categories, highlighted muscles, steps, common mistakes, slow-motion, front/side view, rotate by drag, rep counter.
- **Planner (پلانر):** A/B/C split rotation and an adaptive planner that raises weight, reps or time from your own logged workouts. 48-day calendar (Dec 14, 2026 to Jan 30, 2027 by default, editable).
- **Records (ریکارڈ):** weight log with chart, cardio log (walk, run, cycling, elliptical) with pace, speed, calories and weekly km, strength session history, backup and restore.

All data stays in the phone's browser (localStorage). Nothing is sent anywhere.

Results are estimates, not medical advice.

## Put it on GitHub Pages
1. Create a repository on GitHub (or open your existing one).
2. Upload `index.html`, `README.md` and `preview-exercises.png` to the root of the repository (the `src/` folder is optional; it holds the same code in parts).
3. Go to **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
5. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Editing
`index.html` is built from the files in `src/`:

```
cat src/head.html src/body.html > index.html
printf '<script>\n{\n' >> index.html
cat src/data.js src/gl.js src/app.js >> index.html
printf '}\n</script>\n</body>\n</html>\n' >> index.html
```

3D uses three.js r128 from cdnjs, and fonts from Google Fonts, so the phone needs internet the first time.

## Formula sources
- BMI categories: WHO; Asian cut-offs: WHO expert consultation, Lancet 2004.
- BMR: Mifflin MD, St Jeor ST et al., Am J Clin Nutr 1990.
- Body fat: Hodgdon & Beckett, US Navy, 1984.
- Ideal weight: Devine 1974; Robinson 1983.
- Max heart rate: Tanaka, Monahan & Seals, JACC 2001.
- 1RM: Epley 1985.
- Exercise calories: Compendium of Physical Activities (METs).
