// Packs the app and sample data into one page: node scripts/preview.mjs out.html
import { readFile, writeFile } from 'node:fs/promises';
const read = f => readFile(new URL('../public/' + f, import.meta.url), 'utf8');
const [core, sample, pause, app, css, pcss] = await Promise.all(['core.js', 'sample.js', 'pause.js', 'app.js', 'style.css', 'pause.css'].map(read));
const names = [...core.matchAll(/^export (?:async )?(?:const|function) (\w+)/gm)].map(m => m[1]);
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const js = `const C=(()=>{${strip(core)}\nreturn {${names.join(',')}}})();
const {sampleState}=(({newState,addDays,weekStart,roll,dateKey})=>{${strip(sample)}\nreturn {sampleState}})(C);
const {mountPause}=(()=>{${strip(pause)}\nreturn {mountPause}})();
{${strip(app)}}`.replace(/<\/script/gi, '<\\/script');
await writeFile(process.argv[2] || 'preview.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Pause app preview</title>
<meta name="claude:search" content="A tappable preview of a personal screen time app called Pause, with a step-by-step onboarding, a practice pause and optional sample data. It has Home, Schedules, Leaderboard and Screen Time tabs, app intentions, blocking sessions, streaks, XP, rewards and a pause screen that appears before opening a distracting app. Clean iOS style with white cards on light grey.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${css}\n${pcss}</style></head>
<body><div id="app"></div><script>window.PAUSE_SAMPLE=true;\n${js}</script></body></html>`);
