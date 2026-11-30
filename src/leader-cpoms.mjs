import {LIVE_CPOMS_DATA} from './leader-cpoms-data.mjs?v=20261130live1';

/**
 * AISG My Learners — aggregate-only CPOMS leadership view.
 * Source data is pre-aggregated before publication. No learner/staff identifiers,
 * incident narratives, or exact public counts below the disclosure threshold are
 * present in the published data module.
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

const periodKey=f=>f.period==='All'?'ALL':f.period;
const scopeKey=f=>f.grade!=='All'?f.grade:(f.division==='All'?'All':f.division);
const numeric=v=>Number.isFinite(v)?v:null;
const rate=(n,d)=>numeric(n)!==null&&d?100*n/d:null;
const scopeEnrolment=scope=>{
 if(CPOMS_GRADES.some(g=>g.grade===scope))return LIVE_CPOMS_DATA.enrolment[scope]||0;
 return CPOMS_GRADES.filter(g=>scope==='All'||g.division===scope)
  .reduce((n,g)=>n+(LIVE_CPOMS_DATA.enrolment[g.grade]||0),0);
};
const cpForScope=scope=>CPOMS_GRADES.some(g=>g.grade===scope)?LIVE_CPOMS_DATA.cp.grades[scope]:LIVE_CPOMS_DATA.cp[scope];
const summary=(scope,period)=>({...(LIVE_CPOMS_DATA.scope[scope]?.[period]||{behaviour:0,sel:0,either:0,both:0,documentationOnly:0}),cp:cpForScope(scope),enrolment:scopeEnrolment(scope)});

function profile(division,period,domain){
 const raw=LIVE_CPOMS_DATA.profiles[division]?.[period]?.[domain]||{total:0,unclassified:0,tags:{}};
 const def=CPOMS_TAXONOMY[division][domain];
 return {division,domain,parent:def.parent,total:raw.total,unclassified:raw.unclassified,
  tags:def.tags.map(label=>({label,count:raw.tags?.[label]??0}))};
}

export function leaderCpomsModel(filters={}){
 const f=normalizeCpomsFilters(filters),per=periodKey(f),scope=scopeKey(f);
 const available=CPOMS_GRADES.filter(g=>f.division==='All'||g.division===f.division);
 const divs=CPOMS_DIVISIONS.filter(d=>f.division==='All'||d===f.division);
 return {filters:f,available,scope,total:summary(scope,per),meta:LIVE_CPOMS_DATA.meta,
  trend:CPOMS_MONTHS.map(([month,label])=>({month,label,...summary(scope,month)})),
  grades:available.map(g=>({
   ...g,...summary(g.grade,per),cp:LIVE_CPOMS_DATA.cp.grades[g.grade],
   per100:rate(LIVE_CPOMS_DATA.scope[g.grade]?.[per]?.either,LIVE_CPOMS_DATA.enrolment[g.grade])
  })),
  profiles:f.grade==='All'?divs.flatMap(d=>['Behaviour','SEL'].map(domain=>profile(d,per,domain))):[]};
}

const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('en-US');
const shown=n=>n===null?'&lt;5':fmt(n);
const plainShown=n=>n===null?'<5':fmt(n);
const percent=(n,d)=>numeric(n)!==null&&numeric(d)!==null&&d?(100*n/d).toFixed(1)+'%':'—';
const rateShown=n=>numeric(n)!==null?n.toFixed(1):'&lt;5';
const gradeLabel=g=>g==='K'?'Kindergarten':g.startsWith('G')?'Grade '+g.slice(1):g;
const select=(field,label,options,value)=>'<label class="cpoms-control"><span>'+label+'</span><select data-cpoms-filter="'+field+'">'+options.map(([v,t])=>'<option value="'+escape(v)+'"'+(v===value?' selected':'')+'>'+escape(t)+'</option>').join('')+'</select></label>';
const metric=(label,n,desc,kind='')=>'<article class="cpoms-kpi'+(kind?' '+kind:'')+'"><span>'+label+'</span><strong>'+shown(n)+'</strong><small>'+desc+'</small></article>';
const bar=(n,max,kind)=>'<span aria-hidden="true" class="cpoms-track"><i class="cpoms-fill '+kind+'" style="width:'+(numeric(n)!==null&&max?Math.min(100,n/max*100):0).toFixed(2)+'%"></i></span>';
const maxNumeric=values=>Math.max(1,...values.filter(v=>numeric(v)!==null));

function renderProfile(p){
 const kind=p.domain==='Behaviour'?'beh':'sel';
 const totalText=shown(p.total);
 if(p.total===0)return '<article class="cpoms-panel"><div class="cpoms-kicker">'+p.division+' · '+p.domain+'</div><h3>'+escape(p.parent)+'</h3><p class="cpoms-empty">No records in this selection.</p></article>';
 if(p.total===null)return '<article class="cpoms-panel"><div class="cpoms-kicker">'+p.division+' · '+p.domain+'</div><h3>'+escape(p.parent)+'</h3><p class="cpoms-muted">Fewer than 5 records. Subcategory detail is suppressed.</p></article>';
 return '<article class="cpoms-panel"><div class="cpoms-kicker">'+p.division+' · '+p.domain+'</div><h3>'+escape(p.parent)+'</h3><p class="cpoms-muted">'+totalText+' records · subcategory shares of this parent</p><div class="cpoms-category-list">'+
  p.tags.map(t=>'<div class="cpoms-category-row"><span>'+escape(t.label)+'</span><b>'+shown(t.count)+(numeric(t.count)!==null?' <small>('+percent(t.count,p.total)+')</small>':'')+'</b>'+bar(t.count,p.total,kind)+'</div>').join('')+
  '<div class="cpoms-category-row cpoms-unclassified"><span>No current-division subcategory</span><b>'+shown(p.unclassified)+(numeric(p.unclassified)!==null?' <small>('+percent(p.unclassified,p.total)+')</small>':'')+'</b>'+bar(p.unclassified,p.total,'unknown')+'</div></div></article>';
}

export function renderLeaderCpoms(filters={}){
 const m=leaderCpomsModel(filters),f=m.filters,t=m.total;
 const trendMax=maxNumeric(m.trend.flatMap(r=>[r.behaviour,r.sel]));
 const gradeMax=maxNumeric(m.grades.flatMap(r=>[r.behaviour,r.sel]));
 const scope=f.grade!=='All'?gradeLabel(f.grade):f.division==='All'?'Whole school':f.division;
 const period=f.period==='All'?m.meta.incidentWindow:CPOMS_MONTHS.find(([v])=>v===f.period)[1]+' 2026';
 const docText=plainShown(t.documentationOnly);
 return '<section id="leader-cpoms" class="leader-cpoms" aria-label="Behaviour, social-emotional and Child Protection aggregate evidence">'+
  '<section class="cpoms-intro"><div class="cpoms-kicker">CPOMS · AGGREGATED EVIDENCE</div><h2>Where might learners need additional support?</h2><p>Explore recorded Behaviour and SEL concerns by division, grade and reporting period, alongside a current count of active Child Protection cases.</p><div class="cpoms-notice"><strong>AGGREGATED SNAPSHOT</strong> Incident data: '+escape(m.meta.incidentWindow)+' · grade and active CP snapshot: '+escape(m.meta.gradeSnapshot)+'. No learner names, MIS IDs, staff names or incident narratives are published. Public counts from 1–4 are suppressed.</div></section>'+
  '<section class="cpoms-panel cpoms-filters" aria-label="Filter aggregate evidence">'+
  select('division','Division',[['All','Whole school'],...CPOMS_DIVISIONS.map(d=>[d,d])],f.division)+
  select('grade','Grade',[['All','All grades'],...m.available.map(g=>[g.grade,gradeLabel(g.grade)])],f.grade)+
  select('period','Incident period',[['All','All available months'],...CPOMS_MONTHS.map(([v,l])=>[v,l+' 2026'])],f.period)+
  '<button type="button" data-cpoms-reset>Reset filters</button></section>'+
  '<div class="cpoms-scope"><h2>'+escape(scope)+'</h2><span>'+escape(period)+' · '+fmt(t.enrolment)+' learners in grade snapshot</span></div>'+
  '<div class="cpoms-kpis">'+metric('Behaviour incidents',t.behaviour,'Behaviour parent category')+metric('SEL incidents',t.sel,'Social-emotional parent category')+metric('Either domain',t.either,'Incident records in Behaviour and/or SEL')+metric('Both domains',t.both,'Incident records tagged in both domains')+metric('Active CP cases',t.cp,'Current snapshot · '+m.meta.gradeSnapshot,'cp')+'</div>'+
  '<div class="cpoms-secondary"><span><strong>'+escape(docText)+'</strong> Behavior Documentation Only SEC records in this incident selection</span><span>Active CP is a current case count and does not change with the incident-period filter.</span><span>Counts below '+m.meta.suppressionThreshold+' are suppressed.</span></div>'+
  '<article class="cpoms-panel"><div class="cpoms-kicker">OVER TIME</div><h3>Monthly reporting patterns</h3><p class="cpoms-muted">Behaviour and SEL incident records for the selected division and grade. Suppressed cells contain 1–4 records.</p><div class="cpoms-legend"><span class="cpoms-key beh">Behaviour</span><span class="cpoms-key sel">SEL</span></div>'+
  '<div class="cpoms-table-scroll"><table class="cpoms-table"><thead><tr><th scope="col">Month</th><th scope="col">Behaviour</th><th scope="col">SEL</th><th scope="col">Either domain</th></tr></thead><tbody>'+m.trend.map(r=>'<tr'+(f.period===r.month?' class="cpoms-selected"':'')+'><th scope="row">'+r.label+'</th><td><div class="cpoms-cell-bar">'+bar(r.behaviour,trendMax,'beh')+'<b>'+shown(r.behaviour)+'</b></div></td><td><div class="cpoms-cell-bar">'+bar(r.sel,trendMax,'sel')+'<b>'+shown(r.sel)+'</b></div></td><td>'+shown(r.either)+'</td></tr>').join('')+'</tbody></table></div></article>'+
  '<article class="cpoms-panel"><div class="cpoms-kicker">GRADE-LEVEL PATTERNS</div><h3>Recorded concerns by grade</h3><p class="cpoms-muted">Select a grade to explore its incident totals. Enrolment comes from the '+escape(m.meta.gradeSnapshot)+' student report. CP is current; incident measures use the selected incident period.</p>'+
  '<div class="cpoms-table-scroll"><table class="cpoms-table"><thead><tr><th scope="col">Grade</th><th scope="col">Enrolment</th><th scope="col">Behaviour</th><th scope="col">SEL</th><th scope="col">Either /100 learners</th><th scope="col">Active CP</th></tr></thead><tbody>'+m.grades.map(r=>'<tr'+(f.grade===r.grade?' class="cpoms-selected"':'')+'><th scope="row"><button type="button" class="cpoms-grade-link" data-cpoms-grade="'+r.grade+'" aria-pressed="'+(f.grade===r.grade)+'">'+gradeLabel(r.grade)+'</button></th><td>'+fmt(r.enrolment)+'</td><td><div class="cpoms-cell-bar">'+bar(r.behaviour,gradeMax,'beh')+'<b>'+shown(r.behaviour)+'</b></div></td><td><div class="cpoms-cell-bar">'+bar(r.sel,gradeMax,'sel')+'<b>'+shown(r.sel)+'</b></div></td><td>'+rateShown(r.per100)+'</td><td>'+shown(r.cp)+'</td></tr>').join('')+'</tbody></table></div></article>'+
  (f.grade==='All'?'<div class="cpoms-scope"><h2>Category profiles</h2><span>Division-level detail only · small counts suppressed</span></div><div class="cpoms-profiles">'+m.profiles.map(renderProfile).join('')+'</div>':'<article class="cpoms-panel cpoms-grade-privacy"><div class="cpoms-kicker">CATEGORY DETAIL</div><h3>Subcategories are not published at single-grade level</h3><p class="cpoms-muted">The grade totals above remain available, but the public preview keeps subcategory detail at division level to reduce re-identification risk.</p></article>')+
  '<article class="cpoms-panel"><div class="cpoms-kicker">EVIDENCE QUALITY</div><h3>Interpret before acting</h3><div class="cpoms-quality">'+metric('Incident students matched',m.meta.matchedIncidentStudents,'All names in the incident export matched the grade report')+metric('Grade snapshot learners',m.meta.gradeSnapshotStudents,'Excludes '+m.meta.noGradeRowsExcluded+' rows with no grade')+'</div><ul><li>Elementary records used Secondary-style category labels through much of August and September; this appears as “No current-division subcategory” rather than being silently reclassified.</li><li>'+m.meta.duplicateNamesResolvedLocally+' duplicated names with incident records were resolved locally using category-history matching. A future export should include MIS ID to remove this ambiguity.</li><li>Active CP cases come from the '+escape(m.meta.gradeSnapshot)+' student report and are not a historical monthly series.</li><li>Neither frequency nor category is an automatic MTSS tier.</li></ul></article></section>';
}
