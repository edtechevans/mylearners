import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDemoData} from '../src/data.mjs';
import {createAcademicDemoRecords} from '../src/academic-journey-data.mjs';
import {createExperienceRecords} from '../src/experience-data.mjs';
import {buildLearnerPdfModel,renderLearnerPdf,resolvePdfLearner,presetSections,learnerPdfButton} from '../src/learner-pdf-export.mjs';
const data=generateDemoData(),academic=createAcademicDemoRecords(data.students),experience=createExperienceRecords(data.students);
const g7=data.students.find(s=>s.grade==='G7'), k=data.students.find(s=>s.grade==='K');
const make=(student=g7,role='faculty',allowedStudents=[student])=>buildLearnerPdfModel({student,role,allowedStudents,data,academic,experience,generatedAt:'7 Dec 2026'});
test('adult roles only, selected learner must be inside current authorised scope and synthetic',()=>{
 for(const role of ['faculty','leader','sss']){assert.ok(make(g7,role));assert.match(learnerPdfButton(role),/Export PDF/);}
 for(const role of ['student','board','unknown']){assert.equal(make(g7,role),null);assert.equal(learnerPdfButton(role),'');}
 assert.equal(make(g7,'faculty',[k]),null);
 assert.equal(resolvePdfLearner('leader',{id:'REAL-123'},[{id:'REAL-123'}]),null);
});
test('report sections reflect learner age and use original scale',()=>{
 const secondary=make(),early=make(k);
 assert.ok(secondary.pieces.some(p=>p.id==='map'));
 assert.match(secondary.pieces.find(p=>p.id==='experience').body,/−2 to \+2/);
 assert.ok(!early.pieces.some(p=>p.id==='map'||p.id==='experience'));
 assert.match(early.pieces.find(p=>p.id==='checks').body,/UFLI Foundations/);
 assert.match(secondary.pieces.find(p=>p.id==='achievement').body,/not issued/i);
});
test('selected sections and one learner only; no case notes or private data',()=>{
 const m=make(),html=renderLearnerPdf(m,['overview','reflection']);
 assert.match(html,/Learner Profile/);
 assert.match(html,/FICTIONAL LEARNER DATA/);
 assert.match(html,/@page\{size:A4 portrait/);
 assert.match(html,/Professional reflection/);
 assert.doesNotMatch(html,/<h2>Academic achievement/);
 assert.doesNotMatch(html,/CPOMS|safeguarding narratives|case notes/);
 assert.ok(!html.includes(k.name));
 const detailed=presetSections(m,'detailed');
 assert.ok(detailed.includes('history'));
 assert.ok(!presetSections(m,'quick').includes('history'));
 assert.match(renderLearnerPdf(m,detailed),/RIT history/);
 assert.doesNotMatch(renderLearnerPdf({...m,name:'<script>evil</script>'},['overview']),/<script>/);
});
