import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDemoData} from '../src/data.mjs';
import {createAcademicDemoRecords,academicFor,facultyDemoReport} from '../src/academic-journey-data.mjs';
import {academicInsightsModel,renderLeaderAcademicInsights} from '../src/leader-academic-insights.mjs';
import {courseDetail,demoCourseAssignment} from '../src/leader-course-details.mjs';
const data=generateDemoData(),academic=createAcademicDemoRecords(data.students);
test('DP working results identify specific courses and fictional subject teachers without changing historical groups',()=>{
 const student=data.students.find(s=>s.grade==='G11');
 const record=academicFor(academic,student.id),r=facultyDemoReport(record);
 const science=r.subjects.find(x=>x.subject==='Sciences');
 assert.match(science.course,/^(Biology|Chemistry|Physics) (SL|HL)$/);
 assert.equal(science.courseAssignmentSimulated,true);
 assert.ok(science.teacherName);
 assert.deepEqual(demoCourseAssignment(student,'Sciences'),demoCourseAssignment(student,'Sciences'));
 assert.match(courseDetail(science),/Criterion breakdown not available/);
 assert.ok(record.reports.every(p=>p.subjects.every(x=>!x.courseAssignmentSimulated)));
});
test('MYP hover preserves assessed criteria and does not convert missing to zero',()=>{
 const student=data.students.find(s=>s.grade==='G7'),item=facultyDemoReport(academicFor(academic,student.id)).subjects[0];
 const detail=courseDetail(item);
 for(const x of item.criteria)assert.ok(detail.includes(x.criterion+': '+(x.score==null?'Not assessed':x.score+'/8')));
});
test('course and teacher distributions reconcile to exact same filtered grade records',()=>{
 const m=academicInsightsModel(data,academic,{programme:'DP'});
 assert.ok(m.summary.n>0);
 assert.equal(m.subjects.reduce((n,x)=>n+x.n,0),m.summary.n);
 assert.equal(m.byTeacher.reduce((n,x)=>n+x.n,0),m.summary.n);
 assert.equal(m.summary.counts.reduce((a,b)=>a+b,0),m.summary.n);
 assert.ok(m.rows.every(x=>x.programme==='DP'));
 const course=m.courses[0],n=academicInsightsModel(data,academic,{programme:'DP',course});
 assert.ok(n.rows.every(x=>x.course===course));
 assert.ok(n.byTeacher.every(x=>x.course===course));
 assert.match(renderLeaderAcademicInsights({data,academic}),/Teacher grade distributions/);
});

test('Leaders criteria preview uses shared Faculty/Student markup and distinguishes missing from zero',async()=>{
 const {renderMypCriteria}=await import('../src/subject-grade-tiles.mjs');
 const {criteriaPreviewMarkup,criteriaPreviewAttributes}=await import('../src/leader-criteria-preview.mjs');
 const item={subject:'Sciences',teacher:'Demo Teacher',value:4,framework:'IB MYP',mypBestFit:true,provisional:true,criteria:[{criterion:'A',score:0},{criterion:'B',score:6},{criterion:'C',score:null},{criterion:'D',score:null}]};
 const inline=renderMypCriteria(item),hover=criteriaPreviewMarkup(item);
 assert.ok(hover.includes(inline));
 assert.match(inline,/Criterion A: 0 out of 8/);
 assert.match(inline,/Criterion C: not yet assessed/);
 assert.match(inline,/2\/4 criteria assessed/);
 assert.match(criteriaPreviewAttributes(item),/data-leader-criteria=/);
 assert.doesNotMatch(criteriaPreviewAttributes(item),/ title=/);
 assert.equal(renderMypCriteria({framework:'IB Diploma',value:6}),'');
});
