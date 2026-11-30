import test from 'node:test';
import assert from 'node:assert/strict';
import {leaderCpomsModel,normalizeCpomsFilters,updateCpomsFilters,renderLeaderCpoms,CPOMS_TAXONOMY} from '../src/leader-cpoms.mjs';
import {LIVE_CPOMS_DATA} from '../src/leader-cpoms-data.mjs';

test('published aggregate reconciles whole-school totals',()=>{
 const m=leaderCpomsModel();
 assert.equal(m.total.behaviour,458);
 assert.equal(m.total.sel,266);
 assert.equal(m.total.either,669);
 assert.equal(m.total.both,55);
 assert.equal(m.total.cp,100);
 assert.equal(m.total.enrolment,981);
 assert.equal(m.meta.incidentStudents,420);
});

test('division and grade filters use grade-linked aggregate data',()=>{
 const elementary=leaderCpomsModel({division:'Elementary'});
 assert.equal(elementary.total.behaviour,284);
 assert.equal(elementary.total.sel,156);
 assert.equal(elementary.total.cp,29);
 const g9=leaderCpomsModel({division:'Secondary',grade:'G9'});
 assert.equal(g9.total.behaviour,41);
 assert.equal(g9.total.sel,39);
 assert.equal(g9.total.cp,13);
 assert.equal(g9.total.enrolment,80);
 assert.equal(g9.profiles.length,0);
});

test('small public values are suppressed at the data source',()=>{
 assert.equal(LIVE_CPOMS_DATA.cp.grades.K,null);
 assert.equal(LIVE_CPOMS_DATA.scope.PK3.ALL.behaviour,null);
 assert.equal(LIVE_CPOMS_DATA.scope.G11.ALL.behaviour,null);
 assert.equal(LIVE_CPOMS_DATA.profiles.Secondary.ALL.SEL.tags['Presentation/Hygiene'],null);
});

test('filter normalization prevents cross-division grade selections',()=>{
 assert.equal(normalizeCpomsFilters({division:'Elementary',grade:'G9'}).grade,'All');
 assert.equal(updateCpomsFilters({division:'Secondary',grade:'G9',period:'All'},'division','Elementary').grade,'All');
});

test('taxonomy preserves comma-containing category labels',()=>{
 assert.ok(CPOMS_TAXONOMY.Secondary.Behaviour.tags.some(t=>t.includes('alcohol, tobacco, drugs')));
});

test('markup is aggregate-only without a deployment-status banner',()=>{
 const html=renderLeaderCpoms({division:'Elementary',grade:'K',period:'2026-10'});
 assert.doesNotMatch(html,/NOT LIVE|invented|AGGREGATED SNAPSHOT|Never upload CPOMS/);
 assert.match(html,/Active CP cases/);
 assert.match(html,/&lt;5/);
 assert.match(html,/Subcategories are not published at single-grade level/);
 assert.doesNotMatch(html,/data-student=|data-explorer-student=|data-leader-student=/);
});
