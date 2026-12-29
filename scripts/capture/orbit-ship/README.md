# The Titanic after the hero (`shown.tsx`, 29 Dec 2026)

Orbit's class "Places of interest" (step `l7`) filmed from the app, with the ship drawn complete and her launch carried on out
of the phone. The app's folder is only read: `serve.mjs` makes the changes on the way out.

- `warp.js` where she is and how big, at every moment. `ship.js` the ship. `wide.js` the yard, sky and sea round the phone. `stage.html` puts them together.
- Copy the folder somewhere outside the repo with `geist.woff2` in it, then, with `ORBIT_APP=<the app's folder>`:
  `node take.mjs 350 d 600 1440` and `node take.mjs 262 m 600 1440` (the app's screen, wide and phone page), `python3 phone.py` (the phone's bars),
  `node film.mjs d 6` and `node film.mjs m 6` (the pictures, 60 a second). Everything runs headless.
- It is one loop of 14 seconds with no cut (Liam: "seamlessly moving into and out of the phone"): she glides out and back in, and the
  smoke, the water and each of Orbit's rhythms make a whole number of turns in it, so picture 840 is picture 0 exactly.
