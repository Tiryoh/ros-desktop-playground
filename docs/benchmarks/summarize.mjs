import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

function stats(values) {
  if (!values.length) return '—';
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  const median = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
  return `${median} [${values[0]}–${values.at(-1)}]`;
}

let commit;
console.log('| Route | Visit | Passed | Failed | ms | HTTP bytes | Chunk requests |');
console.log('| --- | --- | ---: | ---: | ---: | ---: | ---: |');
for (const route of ['desktop#tar', 'desktop', 'jazzy-desktop', 'turtlesim', 'jazzy-turtlesim']) {
  const pairs = [];
  for (let pair = 1; pair <= 5; pair++) {
    const file = `${process.argv[2]}/${route.replace('#', '-')}-${pair}.json`;
    const result = JSON.parse(readFileSync(file, 'utf8'));
    commit ??= result.commit;
    assert.deepEqual([result.commit, result.route, result.pair], [commit, route, pair]);
    if (result.passed) {
      assert.equal(result.status, 0);
      pairs.push(result.samples);
    } else console.error(`Failed pair: ${file}`);
  }
  for (const visit of ['cold', 'repeat']) {
    const rows = pairs.map(samples => {
      const selected = samples.filter(row => row.visit === visit);
      assert.deepEqual(selected.map(row => row.stage), ['shell', 'controls', 'movement verified']);
      assert.equal(selected[1].tar, route.endsWith('#tar'));
      return selected[1];
    });
    const cells = ['ms', 'httpBytes', 'chunks'].map(key => stats(rows.map(row => row[key])));
    console.log(`| \`/${route}\` | ${visit} | ${rows.length} | ${5 - rows.length} | ${cells.join(' | ')} |`);
  }
}
