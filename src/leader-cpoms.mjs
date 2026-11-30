/**
 * AISG My Learners — synthetic, aggregate-only CPOMS leadership preview.
 * Never include actual CPOMS records, identifiers, narrative text or school
 * counts in this public repository. A production adapter must authorize the
 * leader and apply disclosure controls BEFORE returning any aggregates.
 */
export const CPOMS_DIVISIONS=['Elementary','Secondary'];
export const CPOMS_GRADES=[
 ...['PK3','PK4','K','G1','G2','G3','G4','G5'].map(grade=>({grade,division:'Elementary'})),
 ...['G6','G7','G8','G9','G10','G11','G12'].map(grade=>({grade,division:'Secondary'}))
];
export const CPOMS_MONTHS=[
 ['2026-07','July'],['2026-08','August'],['2026-09','September'],['2026-10','October']
];
export const CPOMS_TAXONOMY={
 Elementary:{
  Behaviour:{parent:'Behavior ES',tags:['Classroom (Behavior)','Home (Behavior)','Inappropriate Use of Technology (ES)','Online (Behavior)','Other (Behavior)','Peer on Peer Physical (ES)','Peer on Peer Verbal (ES)','Recess (Behavior)']},
  SEL:{parent:'Social Emotional ES',tags:['Classroom (SE)','Emotional Regulation (ES)','Home (SE)','Online (SE)','Other (SE)','Recess (SE)']}
 },
 Secondary:{
  Behaviour:{parent:'Behavior SEC',tags:['Discriminatory or identity harm','Disrespectful Behaviour','Ignoring / Exclusion','Inappropriate use of technology','Peer on Peer Physical','Peer on Peer Verbal','Possession of alcohol, tobacco, drugs, weapons (or replicas) or vaping paraphernalia','Profanity','Sleeping in Class','Unsafe or threatening behaviour']},
  SEL:{parent:'Social Emotional Concerns SEC',tags:['Anxiety/Depressive behaviors','Concerning Comments/Behavior','Emotional Regulation','Noticeable change in behavior/actions','Other','Presentation/Hygiene']}
 }
};
export const CPOMS_FILTERS={division:'All',grade:'All',period:'All'};
export function normalizeCpomsFilters(filters={}){
 const division=CPOMS_DIVISIONS.includes(filters.division)?filters.division:'All';
 const available=CPOMS_GRADES.filter(g=>division==='All'||g.division===division);
 const grade=available.some(g=>g.grade===filters.grade)?filters.grade:'All';
 const period=CPOMS_MONTHS.some(([m])=>m===filters.period)?filters.period:'All';
 return {division,grade,period};
}
export function updateCpomsFilters(filters,field,value){
 if(!Object.hasOwn(CPOMS_FILTERS,field))return normalizeCpomsFilters(filters);
 return normalizeCpomsFilters({...filters,[field]:value,...(field==='division'?{grade:'All'}:{})});
}
function demoTags(total,tags,seed){
 const unclassified=Math.floor(total/5),counts=Object.fromEntries(tags.map(t=>[t,0]));
 for(let i=0;i<total-unclassified;i++)counts[tags[(seed+i*i+3*i)%tags.length]]++;
 return {unclassified,counts};
}
export function demoCpomsRows(){
 return CPOMS_GRADES.flatMap(({grade,division},g)=>CPOMS_MONTHS.map(([month],m)=>{
  // Intentionally invented values; not derived from any school export.
  const behaviour=m===0?0:4+((g*7+m*11+3)%19);
  const sel=m===0?0:3+((g*5+m*7+1)%13);
  const both=m===0?0:Math.min(behaviour,sel,1+(g+m)%4);
  // Fictional safeguarding count for the public preview. Count only: no taxonomy or drill-down.
  const cp=m===0?0:((g*3+m*5)%7===0?1:((g+m)%19===0?2:0));
  const behaviourTags=demoTags(behaviour,CPOMS_TAXONOMY[division].Behaviour.tags,g+m);
  const selTags=demoTags(sel,CPOMS_TAXONOMY[division].SEL.tags,g+2*m);
  return {grade,division,month,behaviour,sel,both,cp,
   documentationOnly:division==='Secondary'&&m>0?(g+m)%5:0,
   behaviourTags,selTags};
 }));
}
export function cpomsRollup(rows){
 return rows.reduce((a,r)=>{
  a.behaviour+=r.behaviour;a.sel+=r.sel;a.both+=r.both;a.cp+=r.cp||0;
  a.records+=r.behaviour+r.sel-r.both;
  a.documentationOnly+=r.documentationOnly;
  a.behaviourUnclassified+=r.behaviourTags.unclassified;
  a.selUnclassified+=r.selTags.unclassified;
  return a;
 },{behaviour:0,sel:0,both:0,cp:0,records:0,documentationOnly:0,behaviourUnclassified:0,selUnclassified:0});
}
function profile(rows,division,domain){
 const selected=rows.filter(r=>r.division===division);
 const def=CPOMS_TAXONOMY[division][domain];
 const key=domain==='Behaviour'?'behaviour':'sel';
 const total=selected.reduce((n,r)=>n+r[key],0);
 const unclassified=selected.reduce((n,r)=>n+r[key+'Tags'].unclassified,0);
 const tags=def.tags.map(label=>({label,count:selected.reduce((n,r)=>n+(r[key+'Tags'].counts[label]||0),0)}))
  .sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label));
 return {division,domain,parent:def.parent,total,unclassified,tags};
}
export function leaderCpomsModel(filters={},rows=demoCpomsRows()){
 const f=normalizeCpomsFilters(filters);
 const available=CPOMS_GRADES.filter(g=>f.division==='All'||g.division===f.division);
 const scoped=rows.filter(r=>(f.division==='All'||r.division===f.division)&&(f.grade==='All'||r.grade===f.grade));
 const periodRows=scoped.filter(r=>f.period==='All'||r.month===f.period);
 const gradeRows=rows.filter(r=>(f.division==='All'||r.division===f.division)&&(f.period==='All'||r.month===f.period));
 const divs=CPOMS_DIVISIONS.filter(d=>available.some(g=>g.division===d&&(f.grade==='All'||g.grade===f.grade)));
 return {filters:f,available,total:cpomsRollup(periodRows),
  trend:CPOMS_MONTHS.map(([month,label])=>({month,label,...cpomsRollup(scoped.filter(r=>r.month===month))})),
  grades:available.map(g=>({...g,...cpomsRollup(gradeRows.filter(r=>r.grade===g.grade))})),
  profiles:divs.flatMap(d=>['Behaviour','SEL'].map(domain=>profile(periodRows,d,domain)))};
}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('en-US');
const percent=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
const gradeLabel=g=>g==='K'?'Kindergarten':g.startsWith('G')?'Grade '+g.slice(1):g;
const select=(field,label,options,value)=>'<label class="cpoms-control"><span>'+label+'</span><select data-cpoms-filter="'+field+'">'+options.map(([v,t])=>'<option value="'+escape(v)+'"'+(v===value?' selected':'')+'>'+escape(t)+'</option>').join('')+'</select></label>';
const metric=(label,n,desc,kind='')=>'<article class="cpoms-kpi'+(kind?' '+kind:'')+'"><span>'+label+'</span><strong>'+fmt(n)+'</strong><small>'+desc+'</small></article>';
const bar=(n,max,kind)=>'<span aria-hidden="true" class="cpoms-track"><i class="cpoms-fill '+kind+'" style="width:'+(max?Math.min(100,n/max*100):0).toFixed(2)+'%"></i></span>';
function renderProfile(p){
 const kind=p.domain==='Behaviour'?'beh':'sel';
 return '<article class="cpoms-panel"><div class="cpoms-kicker">'+p.division+' · '+p.domain+'</div><h3>'+escape(p.parent)+'</h3><p class="cpoms-muted">'+fmt(p.total)+' parent-category records · subcategory shares of this parent</p>'+
  (p.total?'<div class="cpoms-category-list">'+p.tags.map(t=>'<div class="cpoms-category-row"><span>'+escape(t.label)+'</span><b>'+fmt(t.count)+' <small>('+percent(t.count,p.total)+')</small></b>'+bar(t.count,p.total,kind)+'</div>').join('')+
  '<div class="cpoms-category-row cpoms-unclassified"><span>No recognised subcategory</span><b>'+fmt(p.unclassified)+' <small>('+percent(p.unclassified,p.total)+')</small></b>'+bar(p.unclassified,p.total,'unknown')+'</div></div>':'<p class="cpoms-empty">No sample records in this selection.</p>')+'</article>';
}
export function renderLeaderCpoms(filters={}){
 const m=leaderCpomsModel(filters),f=m.filters,t=m.total;
 const trendMax=Math.max(1,...m.trend.flatMap(r=>[r.behaviour,r.sel]));
 const gradeMax=Math.max(1,...m.grades.flatMap(r=>[r.behaviour,r.sel]));
 const scope=f.grade!=='All'?gradeLabel(f.grade):f.division==='All'?'Whole school':f.division;
 const period=f.period==='All'?'July–October 2026':CPOMS_MONTHS.find(([v])=>v===f.period)[1]+' 2026';
 return '<section id="leader-cpoms" class="leader-cpoms" aria-label="Behaviour and social-emotional evidence">'+
  '<section class="cpoms-intro"><div class="cpoms-kicker">CPOMS · AGGREGATED EVIDENCE</div><h2>Where might learners need additional support?</h2><p>Explore recorded concerns by division, grade, category and reporting period. No learner names, profiles or incident narratives.</p><div class="cpoms-notice"><strong>FICTIONAL PREVIEW · NOT LIVE</strong> All counts in this tab are invented. The public role switch is not secure authorisation. Never upload CPOMS data here.</div></section>'+
  '<section class="cpoms-panel cpoms-filters" aria-label="Filter aggregate evidence">'+
  select('division','Division',[['All','Whole school'],...CPOMS_DIVISIONS.map(d=>[d,d])],f.division)+
  select('grade','Grade',[['All','All grades'],...m.available.map(g=>[g.grade,gradeLabel(g.grade)])],f.grade)+
  select('period','Reporting period',[['All','All available months'],...CPOMS_MONTHS.map(([v,l])=>[v,l+' 2026'])],f.period)+
  '<button type="button" data-cpoms-reset>Reset filters</button></section>'+
  '<div class="cpoms-scope"><h2>'+escape(scope)+'</h2><span>'+escape(period)+' · synthetic student-linked records</span></div>'+
  '<div class="cpoms-kpis">'+metric('Behaviour records',t.behaviour,'Behaviour parent category')+metric('SEL records',t.sel,'Social-emotional parent category')+metric('Either domain',t.records,'Deduplicated across these two domains')+metric('Both domains',t.both,'Records tagged in both domains')+metric('Child Protection cases',t.cp,'Count only · no case detail','cp')+'</div>'+
  '<div class="cpoms-secondary"><span><strong>'+fmt(t.documentationOnly)+'</strong> Behaviour Documentation Only SEC (separate in this demo)</span><span>CP is count-only and is not included in Behaviour/SEL overlap figures.</span><span>Records are not necessarily distinct events or distinct students.</span></div>'+
  '<article class="cpoms-panel"><div class="cpoms-kicker">OVER TIME</div><h3>Monthly reporting patterns</h3><p class="cpoms-muted">All available months for the selected division and grade; the reporting-period filter applies to the other views.</p><div class="cpoms-legend"><span class="cpoms-key beh">Behaviour</span><span class="cpoms-key sel">SEL</span></div>'+
  '<div class="cpoms-table-scroll"><table class="cpoms-table"><thead><tr><th scope="col">Month</th><th scope="col">Behaviour records</th><th scope="col">SEL records</th><th scope="col">Either domain</th></tr></thead><tbody>'+m.trend.map(r=>'<tr'+(f.period===r.month?' class="cpoms-selected"':'')+'><th scope="row">'+r.label+'</th><td><div class="cpoms-cell-bar">'+bar(r.behaviour,trendMax,'beh')+'<b>'+fmt(r.behaviour)+'</b></div></td><td><div class="cpoms-cell-bar">'+bar(r.sel,trendMax,'sel')+'<b>'+fmt(r.sel)+'</b></div></td><td>'+fmt(r.records)+'</td></tr>').join('')+'</tbody></table></div></article>'+
  '<article class="cpoms-panel"><div class="cpoms-kicker">GRADE-LEVEL PATTERNS</div><h3>Recorded concerns by grade</h3><p class="cpoms-muted">Select a grade to explore its profile. Counts are not prevalence rates: verified enrolment denominators are not connected.</p>'+
  '<div class="cpoms-table-scroll"><table class="cpoms-table"><thead><tr><th scope="col">Grade</th><th scope="col">Division</th><th scope="col">Behaviour</th><th scope="col">SEL</th><th scope="col">Both</th></tr></thead><tbody>'+m.grades.map(r=>'<tr'+(f.grade===r.grade?' class="cpoms-selected"':'')+'><th scope="row"><button type="button" class="cpoms-grade-link" data-cpoms-grade="'+r.grade+'" aria-pressed="'+(f.grade===r.grade)+'">'+gradeLabel(r.grade)+'</button></th><td>'+r.division+'</td><td><div class="cpoms-cell-bar">'+bar(r.behaviour,gradeMax,'beh')+'<b>'+fmt(r.behaviour)+'</b></div></td><td><div class="cpoms-cell-bar">'+bar(r.sel,gradeMax,'sel')+'<b>'+fmt(r.sel)+'</b></div></td><td>'+fmt(r.both)+'</td></tr>').join('')+'</tbody></table></div></article>'+
  '<div class="cpoms-scope"><h2>Category profiles</h2><span>Original division-specific CPOMS taxonomy</span></div><div class="cpoms-profiles">'+m.profiles.map(renderProfile).join('')+'</div>'+
  '<article class="cpoms-panel"><div class="cpoms-kicker">EVIDENCE QUALITY</div><h3>Interpret before acting</h3><div class="cpoms-quality">'+metric('Behaviour without subcategory',t.behaviourUnclassified,percent(t.behaviourUnclassified,t.behaviour)+' of Behaviour records')+metric('SEL without subcategory',t.selUnclassified,percent(t.selUnclassified,t.sel)+' of SEL records')+'</div><ul><li>ES often records setting; Secondary often records concern type. Do not directly rank their subcategories.</li><li>Reporting changes can alter counts without a change in learner behaviour.</li><li>Real records may carry several subcategory tags; shares can exceed 100% in total.</li><li>Academic categories are excluded. Child Protection is shown as a count only, with no case or subcategory detail.</li><li>In production, very small CP counts should be suppressed to reduce re-identification risk.</li><li>Neither frequency nor category is an automatic MTSS tier.</li></ul><p class="cpoms-muted">Production next step: approved private hosting, Microsoft SSO, server-enforced leadership access, grade-at-incident mapping, verified enrolment, and privacy-controlled aggregate counts of distinct and repeat learners.</p></article></section>';
}
