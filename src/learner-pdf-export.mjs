/** Print-ready, single-learner export for the synthetic My Learners preview.
 * Never ingest CPOMS, safeguarding, raw survey answers, private notes or other learners.
 * Production must pass an independently authorised field projection and verified actor.
 */
import {attendanceSummary,gradeNumber,SCHOOL_YEAR} from './data.mjs';
import {academicFor,facultyDemoReport,latestAcademic} from './academic-journey-data.mjs';
import {MAP_RIT_SUBJECTS,mapRitHistory,mapRitChange,mapRitBand} from './map-rit-achievement.mjs';
import {latestStrandAssessment,strandBand,strandBandLabel} from './map-strand-explorer.mjs';
import {experienceEligible,experienceFor,EXPERIENCE_WINDOWS} from './experience-data.mjs';
import {experienceBand,formatIndex} from './faculty-bands.mjs';
import {ufliLessonFor} from './ufli-demo.mjs';
import {universalScreenerFor} from './universal-screener.mjs';
import {demoTagsForStudent} from './learner-tags.mjs';
import {supportStatusForStudent} from './learner-support-status.mjs';

export const PDF_ROLES=Object.freeze(['faculty','leader','sss']);
const roleLabels={faculty:'Faculty',leader:'Leaders',sss:'Student Support Services'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>Number.isFinite(v)?String(v):'Not available';
const signed=v=>Number.isFinite(v)?(v>0?'+':'')+v:'Not available';
const pct=v=>Number.isFinite(v)?v.toFixed(1)+'%':'Not available';
const fmt=v=>v===null||v===undefined||v===''?'Not available':String(v);
const rows=(head,body)=>'<table><thead><tr>'+head.map(v=>'<th scope="col">'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map((v,i)=>i===0?'<th scope="row">'+esc(fmt(v))+'</th>':'<td>'+esc(fmt(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const section=(title,body,note='')=>'<section><h2>'+esc(title)+'</h2>'+body+(note?'<p class="note">'+esc(note)+'</p>':'')+'</section>';
const empty=()=>'<p class="note">No recorded evidence is available for this section.</p>';
const reportTitle=r=>[r.year,'Grade '+r.grade,r.framework,r.issued?'Issued example':'In-progress demo · not issued'].join(' · ');
const reportTable=r=>'<div class="report-block"><h3>'+esc(reportTitle(r))+'</h3>'+rows(['Subject','Result','Scale / status'],r.subjects.map(x=>[x.subject,x.value,x.provisional?'Provisional best fit · '+x.assessedCriteria+'/4 criteria':x.scale||r.scale]))+'</div>';
const defaultDate=()=>new Date().toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZoneName:undefined});
export function learnerPdfButton(role){
 return PDF_ROLES.includes(role)?'<button type="button" class="learner-pdf-action" data-learner-pdf> <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 11v7m-3-3 3 3 3-3"/></svg> Export PDF</button>':'';
}
/** Caller supplies the same selected learner as the visible profile, never a DOM ID.
 * allowedStudents is evaluated by the app's existing workspace rules on every click.
 */
export function resolvePdfLearner(role,selected,allowedStudents){
 if(!PDF_ROLES.includes(role)||!selected||!/^DEMO-\d{4}$/.test(selected.id))return null;
 return (allowedStudents||[]).find(s=>s.id===selected.id)||null;
}
export function buildLearnerPdfModel({role,student,allowedStudents,data,academic,experience,actor='',generatedAt=defaultDate()}){
 const s=resolvePdfLearner(role,student,allowedStudents);
 if(!s)return null;
 const rec=academicFor(academic,s.id),n=gradeNumber(s.grade);
 const a=data.attendance[s.id]||[],att=a.length?attendanceSummary(a).rate:null;
 const map=data.map[s.id]||[];
 const current=facultyDemoReport(rec);
 const hist=(rec.reports||[]).slice(0,3);
 const mapEligible=n>=3&&n<=10;
 const mapSummaries=mapEligible?MAP_RIT_SUBJECTS.map(subject=>{
  const history=mapRitHistory(map,subject);
  const latest=history.find(w=>w.key==='F26')?.record;
  const change=mapRitChange(map,subject);
  return {subject,history,latest,change};
 }):[];
 const mapHistory=mapSummaries.some(x=>x.history.some(w=>w.record));
 const mapRows=mapSummaries.map(({subject,latest,change})=>[subject,num(latest?.rit),Number.isFinite(latest?.percentile)?'P'+latest.percentile+' · '+(mapRitBand(latest.percentile)?.label||'Not classified'):'Not available',Number.isFinite(change.delta)?signed(change.delta)+' RIT · '+(change.comparison||'prior valid test'):'Not available']);
 const strands=mapEligible?MAP_RIT_SUBJECTS.flatMap(subject=>{
  const a=latestStrandAssessment(map,subject);
  return (a?.goals||[]).map(g=>[subject,a.window||a.key,g.name,num(g.rit),strandBandLabel(strandBand(g))]);
 }):[];
 const checkins=experienceEligible(s)?EXPERIENCE_WINDOWS.slice().reverse().map(w=>[w.label,...['engagement','belonging'].map(metric=>{
  const v=experienceFor(experience,s.id,metric,w.key)?.value;
  return Number.isFinite(v)?formatIndex(v)+' · '+(experienceBand(v)||'unclassified'):'Not available';
 })]):[];
 const early=[];
 const ufli=ufliLessonFor(s);
 if(ufli)early.push(['UFLI Foundations',ufli.code,ufli.phase.label+' · illustrative placement']);
 for(const [mode,label] of [['ixl','IXL Mathematics diagnostic'],['core','Decoding check (mock)'],['fp','Fountas & Pinnell text level']]){
  const item=latestAcademic(rec,mode);
  if(item)early.push([label,item.value,item.label]);
 }
 const screener=universalScreenerFor(s);
 if(screener)early.push(['Universal Screener',screener.percent+'%','2026–27 · fictional, not a validated cutoff']);
 const support=supportStatusForStudent(s);
 // Classroom guidance only: deliberately not SSS casework, diagnoses, or CPOMS.
 const guidance=demoTagsForStudent(s).filter(t=>t.id==='eal'||t.id==='ss').map(t=>[t.fullName,t.strategies[0]]);
 const supportRows=(support?.badges||[]).filter(b=>b.label==='Learning Support'||/^Tier |^EAL/.test(b.label)).map(b=>[b.label,b.fullName||b.label]);
 const pieces=[];
 const add=(id,label,body,defaultOn=true)=>pieces.push({id,label,body,defaultOn});
 add('overview','Student overview',section('Student overview',rows(['Measure','Current view'],[['Attendance',pct(att)],['Grade / division',s.grade+' · '+s.division],['Class',s.classId],['Campus',s.campus]]),'Attendance reflects available synthetic records; it is not an absence count.'));
 add('achievement','Academic achievement',section('Academic achievement',current?reportTable(current):empty(),'In-progress results are not issued report grades. Compare only like programme scales.'));
 if(hist.length)add('history','Historical report cards',section('Historical report cards',hist.map(reportTable).join(''),'Issued fictional examples. Changes in grade and programme scale limit comparisons.'),false);
 if(mapEligible)add('map','MAP Growth',section('MAP Growth · Fall 2026',rows(['Subject','RIT','Achievement percentile','Change'],mapRows)+(mapHistory?'<h3>RIT history · current + three earlier windows</h3>'+rows(['Test window',...MAP_RIT_SUBJECTS],mapSummaries[0].history.slice().reverse().map(w=>[w.label,...mapSummaries.map(x=>num(x.history.find(h=>h.key===w.key)?.record?.rit))])):''),'RIT-point change is not a growth percentile. Achievement percentiles and RIT values are synthetic; missing tests remain unavailable.'));
 if(strands.length)add('strands','MAP strands / goal areas',section('MAP strands and goal areas',rows(['Subject','Window','Goal area','Goal RIT','Descriptor'],strands),'Goal RIT and descriptors are not overall test scores or a new grade.'),false);
 if(checkins.length)add('experience','Engagement and belonging',section('Student experience',rows(['Check-in window','Engagement','Belonging'],checkins),'Student-reported index from −2 to +2, not attainment. Fictional check-ins, not confidential climate survey responses.'));
 if(early.length)add('checks','UFLI and learning check-ins',section('Learning check-ins',rows(['Measure','Latest result','Context'],early),'Measures use different scales and are not interchangeable.'),n<=5);
 if(supportRows.length||guidance.length)add('support','Classroom support and guidance',section('Classroom support and guidance',(supportRows.length?rows(['Support indicator','Context'],supportRows):'')+(guidance.length?'<h3>Classroom strategies</h3>'+rows(['Focus','Example strategy'],guidance):''),'Teacher-facing fictional indicators only. No case notes or safeguarding data.'),false);
 add('reflection','Professional reflection / next steps',section('Professional reflection and next steps','<div class="notes"><p>Strengths and what is working well</p><div></div><p>Questions and barriers to explore</p><div></div><p>Agreed action · owner · review date</p><div></div></div>'));
 return {name:s.name,grade:s.grade,division:s.division,campus:s.campus,role:roleLabels[role],actor:actor||roleLabels[role]+' (demo workspace)',generatedAt,schoolYear:SCHOOL_YEAR,pieces};
}
export function presetSections(model,preset='quick'){
 const all=model.pieces.map(p=>p.id);
 if(preset==='detailed')return all;
 if(preset==='mtss')return all.filter(id=>['overview','achievement','map','strands','experience','checks','support','reflection'].includes(id));
 return model.pieces.filter(p=>p.defaultOn).map(p=>p.id);
}
const PRINT_CSS=`
@page{size:A4 portrait;margin:13mm 13mm 15mm}
:root{color:#23313c;font-family:Arial,"Noto Sans",sans-serif;font-size:10pt;line-height:1.35;--navy:#10324e;--red:#b3223b;--line:#d4dde4}
*{box-sizing:border-box}body{margin:0;background:#e9eef2;color:#23313c}
main{max-width:184mm;margin:14px auto;background:#fff;padding:12mm;box-shadow:0 2px 14px #20364920}
header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid var(--red);padding-bottom:3mm;gap:4mm}
header img{width:27mm;max-height:15mm;object-fit:contain;object-position:right center}
.kicker{font-size:8pt;letter-spacing:.075em;font-weight:bold;color:var(--navy);text-transform:uppercase}
h1{font-size:23pt;color:var(--navy);margin:2px 0;line-height:1.1}
h2{font-size:12pt;color:var(--navy);margin:0 0 2mm;border-left:3px solid var(--red);padding-left:2.5mm;break-after:avoid}
h3{font-size:9.5pt;color:var(--navy);margin:2.5mm 0 1.5mm;break-after:avoid}
.identity{padding:3mm 0 2mm;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:3mm}
.identity strong{display:block;font-size:16pt;color:var(--navy)}
.meta{font-size:8pt;color:#455665;text-align:right;align-self:center}
.disclosure{margin:2.5mm 0;color:#6a2635;font-size:8pt;font-weight:bold}
section{margin:4mm 0;break-inside:auto}
table{width:100%;border-collapse:collapse;font-size:9pt;table-layout:auto}
thead{display:table-header-group}thead th{background:#eaf0f5;color:var(--navy);font-size:8pt}
th,td{padding:1.5mm 2mm;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;overflow-wrap:anywhere}
tbody th{font-weight:600}tr{break-inside:avoid}
.note{font-size:8pt;color:#526471;margin:1.5mm 0 0}
.report-block{margin:2mm 0}
.notes{break-inside:avoid}.notes p{font-weight:600;font-size:9pt;margin:2mm 0 0}.notes div{height:7mm;border-bottom:1px solid #8999a5}
footer{border-top:1px solid var(--line);padding-top:2mm;font-size:8pt;color:#526471;margin-top:4mm}
@media print{html,body{background:white}main{margin:0;padding:0;max-width:none;box-shadow:none}header, .identity{break-inside:avoid}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
@media screen and (max-width:600px){main{padding:5mm;margin:0}.identity{flex-direction:column}.meta{text-align:left;align-self:start}th,td{padding:1mm}table{font-size:8pt}}
`;
export function renderLearnerPdf(model,selected,{logoUrl=''}={}){
 const allowed=new Set(selected);
 const content=model.pieces.filter(p=>allowed.has(p.id)).map(p=>p.body).join('');
 // The logo is a fixed, same-origin bundled asset, never a student image.
 const logo=logoUrl?'<img src="'+esc(logoUrl)+'" alt="AISG">':'';
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AISG Learner Profile</title><style>'+PRINT_CSS+'</style></head><body><main>'+
 '<header><div><div class="kicker">American International School of Guangzhou</div><h1>Learner Profile</h1><div class="note">'+esc(model.schoolYear)+' · My Learners</div></div>'+logo+'</header>'+
 '<div class="identity"><div><strong>'+esc(model.name)+'</strong>'+esc(model.grade)+' · '+esc(model.division)+'</div><div class="meta">Generated '+esc(model.generatedAt)+'<br>Exported by '+esc(model.actor)+'<br>'+esc(model.role)+'</div></div>'+
 '<p class="disclosure">DEMONSTRATION · FICTIONAL LEARNER DATA · NOT AN OFFICIAL REPORT</p>'+
 content+'<footer>Confidential · Authorised AISG staff only · Snapshot of available evidence. Verify current records before acting. Demo only; do not enter real learner information.</footer></main></body></html>';
}
/** Modal + isolated print document. No network service or file persistence.
 * Native print dialog lets the adult choose Save as PDF or a printer.
 */
export function openLearnerPdf(model,{doc=document,returnFocus=null}={}){
 if(!model)return false;
 doc.querySelector('.learner-pdf-dialog')?.remove();
 const dialog=doc.createElement('dialog');
 dialog.className='learner-pdf-dialog';
 dialog.setAttribute('aria-labelledby','learner-pdf-title');
 dialog.innerHTML='<div class="learner-pdf-top"><div><h2 id="learner-pdf-title">Export Learner Profile</h2><p>Choose the sections you need. Print or save as PDF using your browser.</p></div><button type="button" data-pdf-close aria-label="Close export preview">×</button></div>'+
 '<div class="learner-pdf-body"><aside><fieldset><legend>Report sections</legend><div class="learner-pdf-presets"><button type="button" data-preset="quick">Quick profile</button><button type="button" data-preset="detailed">Detailed</button><button type="button" data-preset="mtss">MTSS review</button></div>'+
 model.pieces.map(p=>'<label><input type="checkbox" value="'+esc(p.id)+'"> '+esc(p.label)+'</label>').join('')+
 '</fieldset><p class="learner-pdf-hint">A4 portrait · sections appear only when applicable. No safeguarding or private case notes.</p><p class="learner-pdf-hint" data-pdf-count aria-live="polite"></p></aside>'+
 '<iframe title="Learner profile print preview" sandbox="allow-same-origin allow-modals"></iframe></div>'+
 '<div class="learner-pdf-footer"><small>Fictional preview · print or choose Save as PDF</small><button type="button" data-pdf-print disabled>Print / Save as PDF</button></div>';
 doc.body.append(dialog);
 const frame=dialog.querySelector('iframe'), print=dialog.querySelector('[data-pdf-print]');
 const boxes=Array.from(dialog.querySelectorAll('input[type="checkbox"]'));
 let selected=presetSections(model);
 const refresh=()=>{
  boxes.forEach(b=>b.checked=selected.includes(b.value));
  print.disabled=true;
  dialog.querySelector('[data-pdf-count]').textContent=selected.length+' sections selected';
  frame.srcdoc=renderLearnerPdf(model,selected,{logoUrl:new URL('./assets/aisg-logo.webp',doc.baseURI).href});
 };
 frame.addEventListener('load',()=>{print.disabled=!selected.length;});
 dialog.addEventListener('change',e=>{if(!boxes.includes(e.target))return;selected=boxes.filter(b=>b.checked).map(b=>b.value);refresh();});
 dialog.addEventListener('click',e=>{
  const preset=e.target.closest('[data-preset]');
  if(preset){selected=presetSections(model,preset.dataset.preset);refresh();return;}
  if(e.target.closest('[data-pdf-close]'))dialog.close();
  if(e.target.closest('[data-pdf-print]')&&!print.disabled){frame.contentWindow?.focus();frame.contentWindow?.print();}
 });
 dialog.addEventListener('close',()=>{dialog.remove();returnFocus?.focus?.();},{once:true});
 refresh();dialog.showModal();
 return true;
}
