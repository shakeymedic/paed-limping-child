// Checks the modified Kocher score (Caird et al, J Bone Joint Surg Am 2006;88:1251-7): one
// point each for fever over 38.5 C, not weight bearing, ESR 40 or more, WBC over 12,000 and
// CRP over 20 mg/L. Probability of septic arthritis by score as the tool shows it: 0 16.9%,
// 1 36.7%, 2 62.4%, 3 82.6%, 4 93.1%, 5 97.5%. The abstract (PMID 16757758) confirms 83%, 93%
// and 98% for 3, 4 and 5; the figures for 0 to 2 are not in the abstract and were not
// checked. Runs on index.html and the SharePoint copy.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text } from './helpers.mjs';

after(closeBrowser);

const ITEMS = ['kocher_fever', 'kocher_nwb', 'kocher_esr', 'kocher_wbc', 'kocher_crp'];
const PROB = ['16.9%', '36.7%', '62.4%', '82.6%', '93.1%', '97.5%'];

for (const file of ['index.html', 'paed-limp-standalone.html']) {
    test(`${file}: loads with no script errors; starts at 0 / 5`, async () => {
        const p = await openPage(file);
        assert.deepEqual(p.errors, []);
        assert.equal(await text(p, '#kocherScoreDisplay'), '0 / 5');
        assert.match(await text(p, '#kocherProbDisplay'), /^16\.9%/);
    });

    test(`${file}: each criterion adds one point and the probability matches the tool's table`, async () => {
        const p = await openPage(file);
        for (let i = 0; i < ITEMS.length; i++) {
            await set(p, `input[name="${ITEMS[i]}"][value="Yes"]`, true);
            assert.equal(await text(p, '#kocherScoreDisplay'), `${i + 1} / 5`);
            assert.ok((await text(p, '#kocherProbDisplay')).startsWith(PROB[i + 1]), `score ${i + 1}`);
        }
        assert.match(await text(p, '#kocherActionDisplay'), /Treat as septic arthritis/);
    });

    test(`${file}: answering No does not score, and changing Yes to No takes the point away`, async () => {
        const p = await openPage(file);
        for (const n of ITEMS) await set(p, `input[name="${n}"][value="No"]`, true);
        assert.equal(await text(p, '#kocherScoreDisplay'), '0 / 5');
        await set(p, 'input[name="kocher_crp"][value="Yes"]', true);
        await set(p, 'input[name="kocher_nwb"][value="Yes"]', true);
        assert.equal(await text(p, '#kocherScoreDisplay'), '2 / 5');
        assert.match(await text(p, '#kocherProbDisplay'), /^62\.4%.*aspiration/);
        await set(p, 'input[name="kocher_crp"][value="No"]', true);
        assert.equal(await text(p, '#kocherScoreDisplay'), '1 / 5');
    });

    test(`${file}: the labels state the published cut-offs`, async () => {
        const p = await openPage(file);
        const body = await text(p, 'body');
        assert.match(body, /Fever >38\.5°C/);
        assert.match(body, /ESR ≥40 mm\/hr/);
        assert.match(body, /WBC >12,000/);
        assert.match(body, /CRP >20 mg\/L/);
    });
}
