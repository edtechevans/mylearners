import test from 'node:test';
import assert from 'node:assert/strict';
import {demoCpomsRows,leaderCpomsModel,normalizeCpomsFilters,updateCpomsFilters,renderLeaderCpoms,CPOMS_TAXONOMY} from '../src/leader-cpoms.mjs';
test('aggregate model has no person keys and reconciles domains',()=>{
 const rows=demoCpomsRows(),m=leaderCpomsModel();
 assert.equal(rows.length,60);
 assert.equal(m.total.records,m.total.behaviour+m.total.sel-m.total.both);
 assert.equal(m.total.records,m.trend.reduce((n,r)=>n+r.records,0));
 assert.equal(m.total.records,m.grades.reduce((n,r)=>n+r.records,0));
 assert.equal(m.total.cp,m.trend.reduce((n,r)=>n+r.cp,0));
 assert.equal(m.total.cp,m.grades.reduce((n,r)=>n+r.cp,0));
 for(const r of rows)assert.deepEqual(Object.keys(r).sort(),['grade','division','month','behaviour','sel','both','cp','documentationOnly','behaviourTags','selTags'].sort());
});
test('grade and reporting filters restrict aggregates and preserve context',()=>{
 const m=leaderCpomsModel({division:'Secondary',grade:'G7',period:'2026-09'});
 assert.equal(m.available.length,7);assert.equal(m.profiles.length,2);
 assert.equal(m.total.records,m.trend.find(r=>r.month==='2026-09').records);
 assert.equal(m.total.records,m.grades.find(r=>r.grade==='G7').records);
 assert.equal(normalizeCpomsFilters({division:'Elementary',grade:'G7'}).grade,'All');
 assert.equal(updateCpomsFilters(m.filters,'division','Elementary').grade,'All');
});
test('taxonomy keeps comma-containing category intact and profile denominators reconcile',()=>{
 assert.ok(CPOMS_TAXONOMY.Secondary.Behaviour.tags.some(t=>t.includes('alcohol, tobacco, drugs')));
 for(const p of leaderCpomsModel().profiles)
  assert.equal(p.total,p.unclassified+p.tags.reduce((n,r)=>n+r.count,0));
});
test('markup is visibly fictional, grade limited, and excludes student links',()=>{
 const html=renderLeaderCpoms({division:'Elementary',grade:'G3'});
 assert.match(html,/FICTIONAL PREVIEW/);assert.match(html,/data-cpoms-filter="grade"/);
 assert.doesNotMatch(html,/data-student=|data-explorer-student=|data-leader-student=/);
 assert.doesNotMatch(html,/Social Emotional Concerns SEC/);
 assert.match(html,/Child Protection cases/);
 assert.match(html,/Count only/);
});
