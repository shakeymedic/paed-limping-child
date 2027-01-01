// Checks the modified Kocher criteria count (Caird et al, J Bone Joint Surg Am 2006;88:1251-7): one
// each for fever over 38.5 C, not weight bearing, ESR 40 or more, WBC over 12,000 and CRP over
// 20 mg/L. Since January 2027 the tool shows the count and the published table, never a % for the
// child (MHRA software guidance v1.10g). Table: 0 16.9%, 1 36.7%, 2 62.4%, 3 82.6%, 4 93.1%,
// 5 97.5%. The abstract (PMID 16757758) confirms 83%, 93% and 98% for 3, 4 and 5; the figures for
// 0 to 2 are not in the abstract and were not checked. Runs on index.html and the SharePoint copy.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text } from './helpers.mjs';

after(closeBrowser);

const ITEMS = ['kocher_fever', 'kocher_nwb', 'kocher_esr', 'kocher_wbc', 'kocher_crp'];

for (const file of ['index.html', 'paed-limp-standalone.html']) {
    test(`${file}: loads with no script errors; starts at 0 of 5`, async () => {
        const p = await openPage(file);
        assert.deepEqual(p.errors, []);
        assert.equal(await text(p, '#kocherScoreDisplay'), '0 of 5');
        assert.equal(await p.locator('#kocherProbDisplay, #kocherActionDisplay').count(), 0, 'no probability or action for the child');
    });

    test(`${file}: each criterion adds one to the count; the published table is static`, async () => {
        const p = await openPage(file);
        const table = await text(p, '#kocherTable');
        for (let i = 0; i < ITEMS.length; i++) {
            await set(p, `input[name="${ITEMS[i]}"][value="Yes"]`, true);
            assert.equal(await text(p, '#kocherScoreDisplay'), `${i + 1} of 5`);
            assert.equal(await text(p, '#kocherTable'), table);
        }
        for (const x of ['16.9%', '36.7%', '62.4%', '82.6%', '93.1%', '97.5%']) assert.ok(table.includes(x), x);
    });

    test(`${file}: answering No does not count, and changing Yes to No takes it away`, async () => {
        const p = await openPage(file);
        for (const n of ITEMS) await set(p, `input[name="${n}"][value="No"]`, true);
        assert.equal(await text(p, '#kocherScoreDisplay'), '0 of 5');
        await set(p, 'input[name="kocher_crp"][value="Yes"]', true);
        await set(p, 'input[name="kocher_nwb"][value="Yes"]', true);
        assert.equal(await text(p, '#kocherScoreDisplay'), '2 of 5');
        await set(p, 'input[name="kocher_crp"][value="No"]', true);
        assert.equal(await text(p, '#kocherScoreDisplay'), '1 of 5');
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
