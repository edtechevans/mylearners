// Behaviour & SEL: public demonstration only; real reporting records stay in an authorized private copy.
export const CPOMS_DIVISIONS=['Elementary','Secondary'];
export const CPOMS_GRADES=[...['PK3','PK4','K','G1','G2','G3','G4','G5'].map(grade=>({grade,division:'Elementary'})),...['G6','G7','G8','G9','G10','G11','G12'].map(grade=>({grade,division:'Secondary'}))];
export const CPOMS_TAXONOMY={Behaviour:['Classroom (Behavior)','Home (Behavior)','Inappropriate Use of Technology (ES)','Online (Behavior)','Other (Behavior)','Peer on Peer Physical (ES)','Peer on Peer Verbal (ES)','Recess (Behavior)','Discriminatory or identity harm','Disrespectful Behaviour','Ignoring / Exclusion','Inappropriate use of technology','Peer on Peer Physical','Peer on Peer Verbal','Possession of alcohol, tobacco, drugs, weapons (or replicas) or vaping paraphernalia','Profanity','Sleeping in Class','Unsafe or threatening behaviour','Disrupting Learning','Skipping Class','Skipping class','Unspecified'],SEL:['Classroom (SE)','Emotional Regulation (ES)','Home (SE)','Online (SE)','Other (SE)','Recess (SE)','Anxiety/Depressive behaviors','Concerning Comments/Behavior','Emotional Regulation','Noticeable change in behavior/actions','Other','Presentation/Hygiene','Unspecified']};
export const CPOMS_FILTERS={division:'All',grade:'All',year:'2026–27',period:'All',domain:'All',category:'All',faculty:'All',status:'All',count:'All',view:'Overview',sort:'Total'};
const demo=Array.from({length:72},(_,i)=>{const g=CPOMS_GRADES[(i*7)%CPOMS_GRADES.length];const domain=i%3?'Behaviour':'SEL';return {...g,month:'2026-'+String(8+i%4).padStart(2,'0'),faculty:'Demo reporter '+String.fromCharCode(65+i%6),status:i%8?'Active':'Closed',categories:{[domain]:[CPOMS_TAXONOMY[domain][i%CPOMS_TAXONOMY[domain].length]]}}});
const privateHost=()=>/(^|\.)sharepoint\.com$/i.test(globalThis.location?.hostname||'')||['localhost','127.0.0.1'].includes(globalThis.location?.hostname);
let dataset=null,loadError='';
const records=()=>dataset?.records??(privateHost()?[]:demo);
export function clearCpomsData(){dataset=null;loadError='';}
export function setCpomsError(message){loadError=message;}
export function loadCpomsData(payload){
 if(!privateHost())throw Error('Private data loading is disabled on public hosting.');
 if(payload?.schema!=='aisg-cpoms-private-v1'||!Array.isArray(payload.records)||payload.records.length>100000||!/^\d{4}-\d{2}-\d{2}$/.test(payload.asOf))throw Error('Select the approved prepared reporting JSON.');
 const checked=payload.records.map(r=>{
  if(!r||Object.keys(r).some(k=>!['division','grade','month','faculty','status','categories'].includes(k))||!CPOMS_GRADES.some(g=>g.grade===r.grade&&g.division===r.division)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month)||typeof r.faculty!=='string'||r.faculty.length>150||!['Active','Closed','No Further Action','Unknown'].includes(r.status)||!r.categories||typeof r.categories!=='object')throw Error('Unexpected record structure.');
  const domains=Object.keys(r.categories);
  if(!domains.length||domains.some(d=>!Object.hasOwn(CPOMS_TAXONOMY,d)||!Array.isArray(r.categories[d])||!r.categories[d].length||r.categories[d].some(c=>!CPOMS_TAXONOMY[d].includes(c))))throw Error('Unexpected incident category.');
  return {...r,categories:Object.fromEntries(domains.map(d=>[d,[...new Set(r.categories[d])]]))};
 });
 dataset={records:checked,asOf:payload.asOf};loadError='';
}
const yearOf=m=>{let y=Number(m.slice(0,4))-(Number(m.slice(5))<8?1:0);return y+'–'+String(y+1).slice(-2)};
const unique=a=>[...new Set(a)].sort((a,b)=>a.localeCompare(b));
const domains=['Behaviour','SEL'];
const gradesFor=d=>CPOMS_GRADES.filter(g=>d==='All'||g.division===d);
const tagsFor=d=>unique((d==='All'?domains:[d]).flatMap(k=>CPOMS_TAXONOMY[k]));
export function normalizeCpomsFilters(filters={}){
 const f={...CPOMS_FILTERS,...filters};
 for(const [k,allowed] of Object.entries({division:['All',...CPOMS_DIVISIONS],domain:['All',...domains],view:['Overview','Incident Patterns','Faculty Reporting'],count:['All','1–4','5–9','10–19','20+'],sort:['Total','Faculty','Behaviour','SEL']}))if(!allowed.includes(f[k]))f[k]=CPOMS_FILTERS[k];
 if(!gradesFor(f.division).some(g=>g.grade===f.grade))f.grade='All';
 if(f.category!=='All'&&!tagsFor(f.domain).includes(f.category))f.category='All';
 return f;
}
export function updateCpomsFilters(filters,field,value){
 if(!Object.hasOwn(CPOMS_FILTERS,field))return normalizeCpomsFilters(filters);
 return normalizeCpomsFilters({...filters,[field]:value,...(field==='division'?{grade:'All'}:{}),...(field==='domain'?{category:'All'}:{}),...(field==='year'?{period:'All'}:{})});
}
function matches(r,f){return (f.division==='All'||r.division===f.division)&&(f.grade==='All'||r.grade===f.grade)&&(f.year==='All'||yearOf(r.month)===f.year)&&(f.period==='All'||r.month===f.period)&&(f.status==='All'||r.status===f.status)&&domains.some(d=>(f.domain==='All'||f.domain===d)&&r.categories[d]&&(f.category==='All'||r.categories[d].includes(f.category)))}
const countMatch=(n,f)=>f==='All'||(f==='1–4'&&n>=1&&n<=4)||(f==='5–9'&&n>=5&&n<=9)||(f==='10–19'&&n>=10&&n<=19)||(f==='20+'&&n>=20);
const totals=rows=>({either:rows.length,behaviour:rows.filter(r=>r.categories.Behaviour).length,sel:rows.filter(r=>r.categories.SEL).length,both:rows.filter(r=>r.categories.Behaviour&&r.categories.SEL).length,reporters:new Set(rows.map(r=>r.faculty)).size});
function facultyRows(rows){return unique(rows.map(r=>r.faculty)).map(faculty=>{let rr=rows.filter(r=>r.faculty===faculty),t=totals(rr);return {faculty,...t,last:rr.map(r=>r.month).sort().at(-1)}})}
export function leaderCpomsModel(filters={},source=records()){
 const f=normalizeCpomsFilters(filters),scoped=source.filter(r=>matches(r,f)),reporterOptions=facultyRows(scoped).filter(x=>countMatch(x.either,f.count));
 const eligible=new Set(reporterOptions.map(x=>x.faculty));
 const rows=scoped.filter(r=>eligible.has(r.faculty)&&(f.faculty==='All'||r.faculty===f.faculty));
 const faculty=facultyRows(rows).sort((a,b)=>f.sort==='Faculty'?a.faculty.localeCompare(b.faculty):b[({Total:'either',Behaviour:'behaviour',SEL:'sel'})[f.sort]]-a[({Total:'either',Behaviour:'behaviour',SEL:'sel'})[f.sort]]||a.faculty.localeCompare(b.faculty));
 const gradeList=gradesFor(f.division).filter(g=>f.grade==='All'||g.grade===f.grade);
 const categoryList=domains.filter(d=>f.domain==='All'||f.domain===d).flatMap(domain=>CPOMS_TAXONOMY[domain].filter(c=>f.category==='All'||f.category===c).map(category=>({domain,category,count:rows.filter(r=>r.categories[domain]?.includes(category)).length}))).filter(x=>x.count).sort((a,b)=>b.count-a.count);
 return {filters:f,rows,total:totals(rows),faculty,reporterOptions,gradeList,categoryList,years:unique(source.map(r=>yearOf(r.month))).reverse(),months:unique(source.filter(r=>f.year==='All'||yearOf(r.month)===f.year).map(r=>r.month)),grades:gradeList.map(g=>({...g,...totals(rows.filter(r=>r.grade===g.grade))})),trend:unique(rows.map(r=>r.month)).map(month=>({month,...totals(rows.filter(r=>r.month===month))}))};
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const select=(field,label,values,value)=>'<label class="cpoms-control"><span>'+esc(label)+'</span><select data-cpoms-filter="'+field+'">'+values.map(v=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(v==='All'?'All '+label.toLowerCase():v)+'</option>').join('')+'</select></label>';
const metric=(label,n,desc)=>'<article class="cpoms-kpi"><span>'+esc(label)+'</span><strong>'+n.toLocaleString()+'</strong><small>'+esc(desc)+'</small></article>';
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
const table=(headers,rows)=>'<div class="cpoms-table-scroll"><table class="cpoms-table"><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const panel=(k,h,body)=>'<article class="cpoms-panel"><div class="cpoms-kicker">'+esc(k)+'</div><h3>'+esc(h)+'</h3>'+body+'</article>';
const countbar=(n,max)=>'<div class="cpoms-cell-bar"><span class="cpoms-track"><i class="cpoms-fill beh" style="width:'+(100*n/Math.max(1,max)).toFixed(1)+'%"></i></span><b>'+n+'</b></div>';
export function renderLeaderCpoms(filters={}){
 const m=leaderCpomsModel(filters),f=m.filters,t=m.total,real=!!dataset;
 const status=real?'Prepared private reporting data · '+dataset.asOf:privateHost()?'No private reporting file loaded.':'Public demonstration · synthetic records only. No real incident or faculty data is published.';
 const upload=privateHost()?'<label class="cpoms-control">Load approved private JSON<input type="file" accept=".json,application/json" data-cpoms-load></label><button type="button" data-cpoms-clear>Clear data</button>':'';
 const filter=select('division','Division',['All',...CPOMS_DIVISIONS],f.division)+select('grade','Grade',['All',...gradesFor(f.division).map(g=>g.grade)],f.grade)+select('year','School year',unique(['All',f.year,...m.years]),f.year)+select('period','Month',['All',...m.months],f.period)+select('domain','Top-level category',['All',...domains],f.domain)+select('category','Second-level category',['All',...tagsFor(f.domain)],f.category)+select('faculty','Reporting faculty',unique(['All',f.faculty,...m.reporterOptions.map(r=>r.faculty)]),f.faculty)+select('count','Reporter record count',['All','1–4','5–9','10–19','20+'],f.count)+select('status','Status',['All','Active','Closed','No Further Action','Unknown'],f.status);
 const overview=panel('Grade patterns','Recorded concerns by grade',table(['Grade','Behaviour','SEL','Total'],m.grades.map(g=>['<button type="button" class="cpoms-grade-link" data-cpoms-grade="'+g.grade+'">'+g.grade+'</button>',g.behaviour,g.sel,countbar(g.either,Math.max(...m.grades.map(x=>x.either),1))])))+panel('Over time','Monthly reporting patterns',table(['Month','Behaviour','SEL','Total'],m.trend.map(r=>[esc(r.month),r.behaviour,r.sel,r.either])));
 const patterns=panel('Incident categories','Most recorded incident types',table(['Domain','Incident type','Records'],m.categoryList.map(c=>[esc(c.domain),esc(c.category),countbar(c.count,Math.max(...m.categoryList.map(x=>x.count),1))])))+panel('Grade × incident type','Concentrations by grade',table(['Incident type',...m.gradeList.map(g=>g.grade)],m.categoryList.map(c=>[esc(c.domain+' · '+c.category),...m.gradeList.map(g=>{let n=m.rows.filter(r=>r.grade===g.grade&&r.categories[c.domain]?.includes(c.category)).length;return '<span class="cpoms-heat" style="--heat:'+Math.min(n/20,.85)+'">'+n+'</span>'})])));
 const faculty=panel('Reporting activity','Faculty reporting', '<p class="cpoms-muted">Reporting frequency is not a measure of faculty performance. Counts reflect the selected filters.</p>'+select('sort','Sort by',['Total','Faculty','Behaviour','SEL'],f.sort)+table(['Reporter','Total','Behaviour','SEL','Behaviour %','SEL %','Latest month'],m.faculty.map(r=>[esc(r.faculty),r.either,r.behaviour,r.sel,pct(r.behaviour,r.either),pct(r.sel,r.either),esc(r.last)])));
 return '<section id="leader-cpoms" class="leader-cpoms" aria-label="Behaviour and SEL reporting"><section class="cpoms-intro"><div class="cpoms-kicker">CPOMS · LEADERS</div><h2>Behaviour &amp; SEL</h2><p>Identify patterns, target support and review reporting practice.</p><div class="cpoms-notice">'+esc(status)+'</div>'+ (loadError?'<p role="alert">'+esc(loadError)+'</p>':'')+upload+'</section><section class="cpoms-panel cpoms-filters">'+filter+'<button type="button" data-cpoms-reset>Reset filters</button></section><div class="cpoms-kpis">'+metric('Incident records',t.either,'Each qualifying row counted once')+metric('Behaviour',t.behaviour,'Behaviour-tagged records')+metric('SEL',t.sel,'SEL-tagged records')+metric('Reporting faculty',t.reporters,'Distinct reporting faculty')+'</div><section class="cpoms-panel">'+select('view','View',['Overview','Incident Patterns','Faculty Reporting'],f.view)+'</section>'+(!t.either?'<p class="cpoms-notice">No records match this selection.</p>':'')+(f.view==='Incident Patterns'?patterns:f.view==='Faculty Reporting'?faculty:overview)+'<p class="cpoms-muted">Categories may overlap. Grade reflects the export snapshot, not necessarily grade at the time of incident. Counts are records, not verified unique events. August is the assumed school-year start. Private data requires an access-controlled deployment.</p></section>';
}
