import test from 'node:test';
import assert from 'node:assert/strict';
import {CLIMATE_METRICS,climatePercentage,climateSummary,climateIsSafeToPublish,climateResponseBreakdown,CLIMATE_RESPONSE_LABELS} from '../src/board-climate-data.mjs';
import {renderBoardClimate} from '../src/board-climate-view.mjs';

test('only aggregate, adequately sized results are published',()=>{
 for(const [id,metric] of Object.entries(CLIMATE_METRICS)){
  assert.ok(climateIsSafeToPublish(id),id);
  for(const row of metric.points){
   assert.ok(row.respondents>=20);
   assert.ok(row.favourable<=row.respondents);
   assert.ok(climatePercentage(row)>=0&&climatePercentage(row)<=100);
  }
 }
});
test('deduplicated highlights calculate correctly',()=>{
 assert.equal(climateSummary('g35Belong').percentage,91.8);
 assert.equal(climateSummary('g612Trusted').percentage,93.2);
 assert.equal(climateSummary('fGrowth').percentage,98.5);
 assert.equal(climateSummary('cWelcome').percentage,100);
 assert.equal(climateSummary('g612Trusted').change,6.9);
});
test('Fall 2025 caregiver trend excluded and anomalous item not charted',()=>{
 assert.equal(CLIMATE_METRICS.cWelcome.points.length,2);
 assert.equal(CLIMATE_METRICS.g35Trusted.points.length,2);
});
test('board climate view is aggregated, celebratory and transparent',()=>{
 const html=renderBoardClimate();
 for(const label of ['Reasons to Celebrate','Positive Momentum','Survey methodology','Selected strengths','93.2%','98.5%'])assert.ok(html.includes(label),label);
 for(const field of ['@aisgz.org','@qq.com','16songt','313716296'])assert.ok(!html.includes(field),field);
 assert.ok(html.includes('not a complete climate audit'));
});

test('verified response categories reconcile exactly with the existing Board indicators',()=>{
 const expected={"g35Belong":[124,67,12,5],"g612Belong":[84,217,29,8],"g612Trusted":[142,171,16,7],"g35Trusted":[131,56,14,10],"g35Excited":[93,95,17,6],"g612Interested":[64,212,52,6],"g35TeacherRespect":[156,49,4,2],"g612TeacherRespect":[141,173,21,2],"fGrowth":[39,25,1,0],"fRespect":[28,34,1,0],"fStudentSupport":[11,47,6,1]};
 for(const [id,metric] of Object.entries(CLIMATE_METRICS)){
  const breakdown=climateResponseBreakdown(id);
  if(!expected[id])continue;
  assert.deepEqual(breakdown.map(x=>x.label),CLIMATE_RESPONSE_LABELS);
  assert.deepEqual(breakdown.map(x=>x.count),expected[id]);
  assert.equal(breakdown.reduce((n,r)=>n+r.count,0),metric.points.at(-1).respondents);
  assert.equal(breakdown[0].count+breakdown[1].count,metric.points.at(-1).favourable);
  assert.ok(Math.abs(breakdown.reduce((n,r)=>n+r.percentage,0)-100)<1e-8);
 }
 const html=renderBoardClimate();
 assert.equal((html.match(/class="cw-response-bar"/g)||[]).length,15);
 assert.equal((html.match(/class="cw-response-unavailable"/g)||[]).length,0);
 for(const label of CLIMATE_RESPONSE_LABELS)assert.ok(html.includes(label));
 assert.ok(html.includes('24.9%')&&html.includes('64.2%'));
});

test('caregiver distributions use only actual published grade-band responses, with labelled denominators',()=>{
 const expected={"cWelcome":[65,26,0,0],"cBelong":[46,40,4,0],"cChildSafe":[63,25,0,0],"cActivities":[50,39,1,0]};
 for(const [id,counts] of Object.entries(expected)){
  const breakdown=climateResponseBreakdown(id),total=counts.reduce((a,b)=>a+b,0);
  assert.deepEqual(breakdown.map(r=>r.count),counts);
  assert.deepEqual(breakdown.map(r=>r.label),CLIMATE_RESPONSE_LABELS);
  assert.ok(total<CLIMATE_METRICS[id].points.at(-1).respondents);
  assert.ok(Math.abs(breakdown.reduce((n,r)=>n+r.percentage,0)-100)<1e-8);
  assert.ok(breakdown.every(r=>r.percentage===100*r.count/total));
  assert.ok(renderBoardClimate().includes('Reportable grade bands only · '+total+' of 93 valid responses'));
 }
 assert.equal((renderBoardClimate().match(/class="cw-response-coverage"/g)||[]).length,4);
 assert.equal(climateSummary('cWelcome').percentage,100);
 assert.equal(climateSummary('cBelong').percentage,95.7);
 assert.equal(climateSummary('cChildSafe').percentage,100);
 assert.equal(climateSummary('cActivities').percentage,98.9);
});
