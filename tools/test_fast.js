// The same checks as `node test.js`, several at a time: 3 to 7 minutes where one after the other takes 12 or more.
//
//     node tools/test_fast.js                     everything
//     node tools/test_fast.js "Placing buildings" only the sections of test.js whose first comment has these words
//
// It cuts test.js at its own top-level comments, so a new check is picked up by itself. Moving or renaming one of the comments
// in CUTS stops it with an error instead of leaving a check out.
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const root = path.resolve(__dirname, '..'), only = process.argv[2], out = fs.mkdtempSync(path.join(os.tmpdir(), 'town-test-'));
process.on('exit', () => fs.rmSync(out, { recursive: true, force: true }));
const src = fs.readFileSync(path.join(root, 'test.js'), 'utf8').replace(/\r\n/g, '\n').replace(/'\.\/public\//g, () => `'${root.replace(/\\/g, '/')}/public/`), lines = src.split('\n');
const jobs = [], add = (name, code) => { const file = path.join(out, `${name}.js`); fs.writeFileSync(file, code); jobs.push({ name, file }); };
const at = text => { const i = lines.findIndex(l => l.startsWith(text)); if (i < 0) throw new Error(`test.js has no line that starts with: ${text}`); return i; };
const first = at('const SEEDS'), head = lines.slice(0, first).join('\n') + '\n';

if (only) {
  const helpers = [...lines.slice(first).join('\n').matchAll(/^function [\s\S]*?^}$/gm)].map(m => m[0]).join('\n'), starts = lines.map((l, i) => i > first && /^\/\/ (?!\.\.\.)/.test(l) && !lines[i - 1].startsWith('//') ? i : -1).filter(i => i > 0);
  starts.forEach((a, n) => { const part = lines.slice(a, starts[n + 1]).join('\n'); if (part.split('\n{')[0].toLowerCase().includes(only.toLowerCase())) add(lines[a].slice(3, 40).replace(/\W+/g, '-'), `${head}\nconst fs = require('fs');\n${helpers}\n${part.replace(/^const fs = .*$/m, '').replace(/^function [\s\S]*?^}$/gm, '')}`); });
  if (!jobs.length) throw new Error(`no section of test.js is called ${only}`);
} else {
  const CUTS = { main: 'const SEEDS', walk: '// Walk mode: you start', route: '// Follow every reachable tile edge', wild: '// Woodland and jungle', destroy: '// Destroying things', battle: '// Battlefield: traverse', factory: '// Factory: traverse',
    cargo: '// Cargo rectangles', harbor: '// Piers and doors', military: '// Military settings replace', civic: '// Civic buildings: every one', auto: '// On auto, places differ', noir: '// Noir uses three', drawn: '// ...and on every kind', streets: '// Street and alley: teams' };
  const cuts = Object.entries(CUTS).map(([name, text]) => [name, at(text)]).sort((a, b) => a[1] - b[1]), part = {};
  cuts.forEach(([name, a], n) => part[name] = lines.slice(a, cuts[n + 1]?.[1]).join('\n') + '\n');
  // The loop over all towns in ten, by condition and water. Each keeps its sums, and the checks on the totals come at the end.
  const cut = part.main.indexOf('assert(mean.low'), loop = part.main.slice(0, cut);
  for (const condition of ['intact', 'wartorn']) for (const k of [0, 1, 2, 3, 4]) {
    const mine = loop.replace("of ['intact', 'wartorn']) for (const water of WATERS)", `of ['${condition}']) for (const water of WATERS.filter((_, i) => i % 5 === ${k}))`);
    if (mine === loop || cut < 0) throw new Error('the loop over all towns in test.js looks different now');
    add(`towns-${condition}-${k}`, `${head}${mine}\nrequire('fs').writeFileSync(__filename + 'on', JSON.stringify({ mean, floors, runs }));`);
  }
  part.totals = part.main.slice(cut);
  const yard = part.cargo.match(/^function checkFreightYard[\s\S]*?^}$/m)[0];
  for (const name of ['walk', 'destroy', 'cargo', 'military', 'civic', 'auto', 'noir', 'drawn', 'streets']) add(name, head + part[name]);
  for (const name of ['wild', 'battle', 'factory']) add(name, head + part.route + part[name]);
  add('harbor', `${head}${yard}\n${part.harbor}`);
  jobs.totals = () => {
    const sum = { mean: {}, floors: {}, runs: 0 };
    for (const f of fs.readdirSync(out).filter(f => f.endsWith('.json'))) { const one = JSON.parse(fs.readFileSync(path.join(out, f))); sum.runs += one.runs; for (const key of ['mean', 'floors']) for (const k in one[key]) sum[key][k] = (sum[key][k] || 0) + one[key][k]; }
    add('totals', `${head}const { mean, floors, runs } = ${JSON.stringify(sum)};\n${part.totals}`);
    return jobs.at(-1);
  };
}

const began = Date.now(), failed = [];
const run = ({ name, file }) => new Promise(done => {
  const start = Date.now(), child = spawn(process.execPath, [file], { cwd: root }), said = [];
  for (const s of [child.stdout, child.stderr]) s.on('data', d => said.push(d));
  child.on('close', code => {
    const text = Buffer.concat(said).toString().trim();
    console.log(`${code ? 'FAIL' : 'pass'} ${name} ${((Date.now() - start) / 1000).toFixed(0)}s${code || only ? '\n' + text.split('\n').slice(0, 25).join('\n') : ''}`);
    if (code) failed.push(name);
    done();
  });
});
(async () => {
  const queue = [...jobs], count = queue.length;
  await Promise.all(Array.from({ length: Math.max(2, Math.min(12, os.cpus().length >> 1)) }, async () => { while (queue.length) await run(queue.shift()); }));
  if (jobs.totals && !failed.length) await run(jobs.totals());
  console.log(`${count - failed.length} of ${count} parts pass, ${((Date.now() - began) / 1000).toFixed(0)}s${failed.length ? '. Failed: ' + failed.join(', ') : ''}`);
  process.exit(failed.length ? 1 : 0);
})();
