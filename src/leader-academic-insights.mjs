/** Leaders: current synthetic secondary grade distributions; not staff appraisal. */
import {gradeNumber} from './data.mjs';
import {academicFor,facultyDemoReport} from './academic-journey-data.mjs';
import {courseLabel,teacherLabel} from './leader-course-details.mjs';
import {esc} from './v2-ui.mjs';
const s=v=>esc(String(v??''));
export const INSIGHT_DEFAULTS=Object.freeze({programme:'all',grade:'all',course:'all',teacher:'all',sort:'name'});
const ordered=values=>[...new Set(values)].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
export function academicInsightsModel(data,academic,filters={}){
 const f={...INSIGHT_DEFAULTS,...filters};
 const all=(data.students||[]).flatMap(student=>{
  const report=facultyDemoReport(academicFor(academic,student.id));
  if(!report?.testing||report.scale!=='1–7')return [];
  return report.subjects.flatMap(item=>{
   if(item.value==null||String(item.value).trim()==='')return [];
   const score=Number(item.value);
   return Number.isInteger(score)&&score>=1&&score<=7?[{
    learnerId:student.id,grade:student.grade,programme:gradeNumber(student.grade)>=11?'DP':'MYP',
    subject:item.subject,course:courseLabel(item),teacher:teacherLabel(item),score,provisional:!!item.provisional
   }]:[];
  });
 });
 const programmeRows=all.filter(x=>f.programme==='all'||x.programme===f.programme);
 const grades=ordered(programmeRows.map(x=>x.grade));
 const gradeRows=programmeRows.filter(x=>f.grade==='all'||x.grade===f.grade);
 const courses=ordered(gradeRows.map(x=>x.course));
 const courseRows=gradeRows.filter(x=>f.course==='all'||x.course===f.course);
 const teachers=ordered(courseRows.map(x=>x.teacher));
 const rows=courseRows.filter(x=>f.teacher==='all'||x.teacher===f.teacher);
 const stats=entries=>{
  const counts=Array(7).fill(0);for(const e of entries)counts[e.score-1]++;
  return {n:entries.length,learners:new Set(entries.map(e=>e.learnerId)).size,
   avg:entries.length?entries.reduce((sum,e)=>sum+e.score,0)/entries.length:null,
   low:counts.slice(0,3).reduce((a,b)=>a+b,0),counts,
   provisional:entries.filter(e=>e.provisional).length};
 };
 const group=(withTeacher)=>{
  const map=new Map();for(const e of rows){
   const key=JSON.stringify([e.programme,e.course,withTeacher?e.teacher:'']);
   if(!map.has(key))map.set(key,[]);map.get(key).push(e);
  }
  const result=[...map.values()].map(items=>({programme:items[0].programme,course:items[0].course,teacher:withTeacher?items[0].teacher:'',...stats(items)}));
  const name=(a,b)=>a.programme.localeCompare(b.programme)||a.course.localeCompare(b.course)||a.teacher.localeCompare(b.teacher);
  return result.sort((a,b)=>(f.sort==='low'?a.avg-b.avg:f.sort==='high'?b.avg-a.avg:f.sort==='count'?b.n-a.n:0)||name(a,b));
 };
 return {grades,courses,teachers,rows,summary:stats(rows),subjects:group(false),byTeacher:group(true)};
}
const select=(label,key,values,value)=>'<label class="insight-field"><span>'+s(label)+'</span><select data-leader-insights-filter="'+s(key)+'" aria-label="'+s(label)+'">'+values.map(([v,l])=>'<option value="'+s(v)+'"'+(v===value?' selected':'')+'>'+s(l)+'</option>').join('')+'</select></label>';
const number=n=>n==null?'—':n.toFixed(2);
const percent=(n,d)=>d?Math.round(100*n/d)+'%':'—';
const bar=x=>'<div class="insight-mean"><span class="insight-track" aria-hidden="true"><i style="width:'+((x.avg||0)/7*100).toFixed(1)+'%"></i></span><b>'+number(x.avg)+'</b></div>';
function table(items,teacher=false){
 if(!items.length)return '<p class="insight-empty">No matching graded subject records.</p>';
 return '<div class="insight-scroll"><table class="insight-table"><thead><tr><th scope="col">'+(teacher?'Teacher':'Course')+'</th>'+(teacher?'<th scope="col">Course</th>':'')+
 '<th scope="col">Programme</th><th scope="col">Results</th><th scope="col">Mean / 7</th><th scope="col">1–3</th><th scope="col">4</th><th scope="col">5–6</th><th scope="col">7</th><th scope="col">Projected</th></tr></thead><tbody>'+
 items.map(x=>'<tr><th scope="row">'+s(teacher?x.teacher:x.course)+'</th>'+(teacher?'<td>'+s(x.course)+'</td>':'')+'<td>'+s(x.programme)+'</td><td>'+x.n+'</td><td>'+bar(x)+'</td>'+
 [x.low,x.counts[3],x.counts[4]+x.counts[5],x.counts[6]].map((v,i)=>'<td><span class="insight-band b'+i+'" title="'+s(v+' of '+x.n+' results')+'">'+percent(v,x.n)+'</span></td>').join('')+
 '<td>'+x.provisional+'</td></tr>').join('')+'</tbody></table></div>';
}
export function renderLeaderAcademicInsights({data,academic,filters={}}){
 const f={...INSIGHT_DEFAULTS,...filters},m=academicInsightsModel(data,academic,f),x=m.summary;
 return '<section class="leader-insights" aria-label="Academic insights"><div class="insight-heading"><div><h2>Academic performance</h2><p>Current 2026–27 subject grades · 1–7 scale · fictional demonstration, not issued reports</p></div><span class="insight-demo">DEMO DATA</span></div>'+
 '<div class="insight-filters">'+select('Programme','programme',[['all','All secondary'],['MYP','MYP'],['DP','DP']],f.programme)+
 select('Grade','grade',[['all','All grades'],...m.grades.map(g=>[g,g])],f.grade)+
 select('Course','course',[['all','All courses'],...m.courses.map(g=>[g,g])],f.course)+
 select('Teacher','teacher',[['all','All teachers'],...m.teachers.map(g=>[g,g])],f.teacher)+
 select('Sort','sort',[['name','Course / teacher'],['low','Lowest mean first'],['high','Highest mean first'],['count','Most results']],f.sort)+
 '<button type="button" data-leader-insights-reset>Reset</button></div>'+
 '<div class="insight-metrics"><article><small>Subject grades</small><strong>'+x.n+'</strong></article><article><small>Learners</small><strong>'+x.learners+'</strong></article><article><small>Mean / 7</small><strong>'+number(x.avg)+'</strong></article><article><small>Grades 1–3</small><strong>'+percent(x.low,x.n)+'</strong><small>'+x.low+' results</small></article><article><small>Projected MYP grades</small><strong>'+x.provisional+'</strong></article></div>'+
 '<h3>Subject performance</h3><p>Results grouped by programme and specific course, including DP level.</p>'+table(m.subjects)+
 '<h3>Teacher grade distributions</h3><p>Compare teachers within the same programme and course. Counts are subject results, not assessments or measures of teacher effectiveness.</p>'+table(m.byTeacher,true)+
 '<p class="insight-note">Percentages show shares of graded subject records. Missing grades are excluded; MYP projected best-fit grades are included and counted separately. Small cohorts and different student groups limit comparisons. DP course and teacher assignments are fictional examples; actual enrolment and gradebook data require secure source integration.</p></section>';
}
