/** AISG My Learners: deterministic, strictly fictional academic evidence.
 *
 * 1) Two separate synthetic report sources:
 *    - 2026–27 non-issued TEST snapshot: all learners and all current-grade
 *      subjects have example results, for Faculty/Leaders UI testing.
 *    - Previously issued fictional historical reports, retained unchanged.
 *    PK–G5 use developmental descriptors; G6–10 MYP and G11–12 DP use 1–7.
 *    Testing results are not actual or issued school grades. Programme scales
 *    are NOT comparable longitudinally.
 * 2) IXL Mathematics: simulated overall diagnostic levels for G1–10 (0–1300).
 *    Not IXL practice SmartScores and not a percentage.
 * 3) Core Phonics: a *mock classroom 50-item decoding check*, not an official
 *    CORE Phonics Survey total/benchmark. Included for K–G5 only.
 * 4) Fountas & Pinnell: mock text levels A–Z+, K–G5 only, not grades/percentiles.
 *
 * No real AISG students, accounts, survey records or assessment exports are used.
 */
import {hash,rng,clamp,gradeNumber,GRADES} from './data.mjs';
import {MYP_CRITERIA,mypBestFit} from './myp-best-fit.mjs';
import {demoCourseAssignment} from './leader-course-details.mjs';

export const DEMO_REPORT_YEAR='2026–27';
export const REPORT_PERIODS=Object.freeze([
 {end:2026,label:'2025–26'},
 {end:2025,label:'2024–25'},
 {end:2024,label:'2023–24'}
]);
export const ACADEMIC_CHECKINS=Object.freeze([
 {year:2024,label:'Fall 2024'},
 {year:2025,label:'Fall 2025'},
 {year:2026,label:'Fall 2026'}
]);
export const PRIMARY_DESCRIPTORS=Object.freeze([
 'Emerging','Developing','Applying','Extending'
]);
export const READING_LEVELS=Object.freeze([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ','Z+']);
export const ACADEMIC_MODES=Object.freeze([
 {id:'report',label:'Report card',short:'Report card'},
 {id:'ixl',label:'IXL Mathematics',short:'IXL Math'},
 {id:'core',label:'Core Phonics',short:'Core Phonics'},
 {id:'fp',label:'F&P Reading',short:'F&P'}
]);
const SUBJECTS_EARLY=Object.freeze([
 'Early Literacy','Early Mathematics','Inquiry & Play','Creative Arts','Physical Development'
]);
const SUBJECTS_ES=Object.freeze([
 'English Language Arts','Mathematics','Science','Social Studies','Arts','Physical Education'
]);
const SUBJECTS_MYP=Object.freeze([
 'Language & Literature','Mathematics','Sciences','Individuals & Societies',
 'Language Acquisition','Design','Arts','Physical & Health Education'
]);
const SUBJECTS_DP=Object.freeze([
 'Language & Literature','Mathematics','Sciences','Individuals & Societies',
 'Language Acquisition','Arts / Elective'
]);
export const academicModesFor=grade=>{
 const n=gradeNumber(grade);
 return ['report',...(n>=1&&n<=10?['ixl']:[]),...(n>=0&&n<=5?['core','fp']:[])];
};
export const reportSubjectsFor=grade=>{
 const n=gradeNumber(grade);
 return n<0?SUBJECTS_EARLY:n<=5?SUBJECTS_ES:n<=10?SUBJECTS_MYP:SUBJECTS_DP;
};
export const reportFrameworkFor=grade=>{
 const n=gradeNumber(grade);
 return n<0?'Early years development':n<=5?'Elementary learning continuum':n<=10?'IB MYP':'IB Diploma';
};
const pseudo=(key)=>rng(hash(key))();
const currentGradeInYear=(student,startYear)=>{
 const gradeIndex=GRADES.indexOf(student.grade)-(2026-startYear);
 return gradeIndex>=0?GRADES[gradeIndex]:null;
};
const hasBeenEnrolled=(student,year)=>Number(String(student.enrolledDate||'9999').slice(0,4))<=year;
const issuer=(student,period)=>{
 const grade=currentGradeInYear(student,period.end-1);
 return grade&&hasBeenEnrolled(student,period.end-1)?grade:null;
};
const reportValue=(student,subject,year,grade)=>{
 const n=gradeNumber(grade);
 const studentStrength=(pseudo(student.id+'-report-personal')-.5)*1.8;
 const subjectStrength=(pseudo(student.id+'-'+subject+'-talent')-.5)*1.6;
 const variation=(pseudo(student.id+'-'+subject+'-'+year+'-reported')-.5)*1.5;
 const tendency=4.8+studentStrength+subjectStrength+variation+(year-2024)*.10;
 return n<=5?
  PRIMARY_DESCRIPTORS[clamp(Math.round(tendency-3),0,3)]:
  String(clamp(Math.round(tendency),1,7));
};
/** Graded examples for testing the current-year Faculty and Leaders views only.
 * Never mark these as issued or incorporate them into historical report tabs.
 * A deterministic distribution exercises all four report-card colour thresholds.
 */
function testNumericGrade(student,subject){
 const draw=hash(student.id+'|'+subject+'|2026-27-report-test')%100;
 const cutoffs=[2,6,16,34,59,82,100];
 return String(1+cutoffs.findIndex(limit=>draw<limit));
}
function createMypWorkingSubject(student,subject,framework){
 const target=Number(testNumericGrade(student,subject));
 const assessedCriteria=1+hash(student.id+'|'+subject+'|2026-27-myp-criteria-count')%4;
 const start=hash(student.id+'|'+subject+'|2026-27-myp-criteria-start')%4;
 const selected=new Set(Array.from({length:assessedCriteria},(_,i)=>MYP_CRITERIA[(start+i)%4]));
 const criteria=MYP_CRITERIA.map(criterion=>({
  criterion,score:selected.has(criterion)?target:null
 }));
 const bestFit=mypBestFit(criteria);
 return {
  subject,value:bestFit.grade===null?null:String(bestFit.grade),
  scale:'1–7',framework,criteria,
  mypBestFit:true,provisional:bestFit.provisional,
  assessedCriteria:bestFit.criteriaCount,criteriaTotal:4,
  projectedCriteriaTotal:bestFit.projectedTotal
 };
}
function createWorkingReport(student){
 const grade=student.grade,framework=reportFrameworkFor(grade),n=gradeNumber(grade);
 const scale=n<=5?'descriptors':'1–7';
 return {
  year:DEMO_REPORT_YEAR,end:2027,grade,framework,scale,
  issued:false,testing:true,simulated:true,
  subjects:reportSubjectsFor(grade).map(subject=>({
   ...(n>=6&&n<=10?createMypWorkingSubject(student,subject,framework):({
    subject,value:scale==='1–7'?testNumericGrade(student,subject):
     reportValue(student,subject,2027,grade),scale,framework
   })),...demoCourseAssignment(student,subject)}))
 };
}
/** The latest in-progress demonstration grade set; not a published report. */
export function facultyDemoReport(record){
 return record?.workingReport||record?.reports?.[0]||null;
}

function createReports(student){
 return REPORT_PERIODS.flatMap(period=>{
  const grade=issuer(student,period);
  if(!grade)return [];
  const framework=reportFrameworkFor(grade);
  const scale=gradeNumber(grade)<=5?'descriptors':'1–7';
  return [{
   year:period.label,end:period.end,grade,framework,scale,
   issued:true,simulated:true,
   subjects:reportSubjectsFor(grade).map(subject=>({
    subject,value:reportValue(student,subject,period.end,grade),
    scale,framework
   }))
  }];
 });
}
const range=(min,max,n)=>clamp(n,min,max);
// IXL LevelUp diagnostics are separate from IXL practice SmartScores.
// Incomplete exports contain "--", which must never be treated as a zero.
// All coverage decisions and values here are deterministic *synthetic* examples.
const IXL_DOMAINS_ES=[
 'Measurement and Data','Number and Operations in Base Ten',
 'Operations and Algebraic Thinking','Geometry',
 'Number and Operations-Fractions'
];
const IXL_DOMAINS_SEC=[
 'Ratios and Proportional Relationships','Expressions and Equations',
 'The Number System','Statistics and Probability','Functions'
];
function createIXL(student){
 const current=gradeNumber(student.grade);
 if(current<1||current>10)return [];
 return ACADEMIC_CHECKINS.flatMap(window=>{
  const grade=currentGradeInYear(student,window.year);
  const n=grade?gradeNumber(grade):-1;
  if(n<1||n>10||!hasBeenEnrolled(student,window.year))return [];
  const percentileSeed=pseudo(student.id+'-ixl-coverage-'+window.year);
  const threshold=n<=5?.89:n===6?.38:n===7?.18:.08;
  const seat=Number(student.id.slice(-4))%20;
  const complete=seat===1||percentileSeed<threshold;
  const identity={date:window.label,year:window.year,grade,
   measure:'Illustrative IXL Mathematics diagnostic level, not a SmartScore',
   source:'Synthetic IXL LevelUp-style export',simulated:true};
  if(!complete)return [{...identity,level:null,scoreLabel:null,
   scaleScore:null,percentile:null,tier:null,domains:[],status:'not-completed'}];
  const aptitude=(pseudo(student.id+'-ixl-aptitude')-.5)*86;
  const individual=(pseudo(student.id+'-ixl-'+window.year)-.5)*24;
  const level=range(80,1150,Math.round((n*100+49+aptitude+individual)/5)*5);
  const scaleScore=Math.round((80+n*19+pseudo(student.id+'-ixl-scale-'+window.year)*18)*100)/100;
  const percentile=range(1,99,Math.round(50+(level-(n*100+50))*.28));
  const tier=level>=n*100+80?'Above grade':
   level>=n*100+0?'On grade':
   level>=n*100-75?'Below grade':'Far below grade';
  const names=n<=5?IXL_DOMAINS_ES:IXL_DOMAINS_SEC;
  const domains=names.map(name=>{
   const score=range(40,1200,Math.round((level+(pseudo(student.id+name+window.year)-.5)*125)/10)*10);
   const p=range(1,99,Math.round(percentile+(pseudo(name+student.id+window.year)-.5)*25));
   const t=score>=n*100+80?'Above grade':score>=n*100?'On grade':
    score>=n*100-75?'Below grade':'Far below grade';
   return {name,score,scoreLabel:String(score),tier:t,percentile:p,atLeast:false};
  });
  return [{...identity,level,scoreLabel:String(level),scaleScore,percentile,
   tier,domains,status:'completed'}];
 }).sort((a,b)=>a.year-b.year);
}
function createCore(student){
 const current=gradeNumber(student.grade);
 if(current<0||current>5)return [];
 return ACADEMIC_CHECKINS.flatMap(window=>{
  const grade=currentGradeInYear(student,window.year);
  const n=grade?gradeNumber(grade):-1;
  if(n<0||n>5||!hasBeenEnrolled(student,window.year))return [];
  const readiness=(pseudo(student.id+'-core-readiness')-.5)*14;
  const variation=(pseudo(student.id+'-core-'+window.year)-.5)*6;
  const correct=range(0,50,Math.round(17+6*n+readiness+variation));
  return [{
   date:window.label,year:window.year,grade,correct,assessed:50,
   measure:'Fictional decoding-item check, not a published CORE Phonics total',
   simulated:true
  }];
 }).sort((a,b)=>a.year-b.year);
}
function createFP(student){
 const current=gradeNumber(student.grade);
 if(current<0||current>5)return [];
 const targets=[3,8,11,14,17,19];
 return ACADEMIC_CHECKINS.flatMap(window=>{
  const grade=currentGradeInYear(student,window.year);
  const n=grade?gradeNumber(grade):-1;
  if(n<0||n>5||!hasBeenEnrolled(student,window.year))return [];
  const personal=(pseudo(student.id+'-fp-reader')-.5)*5;
  const variation=(pseudo(student.id+'-fp-'+window.year)-.5)*2;
  const index=range(0,26,Math.round(targets[n]+personal+variation));
  return [{
   date:window.label,year:window.year,grade,level:READING_LEVELS[index],
   measure:'Illustrative F&P text level, not a grade or percentile',
   simulated:true
  }];
 }).sort((a,b)=>a.year-b.year);
}
export function createAcademicDemoRecords(students){
 const records=new Map();
 for(const student of students||[]){
  if(!/^DEMO-\d{4}$/.test(student.id))throw Error('Only fictional student identifiers are accepted');
  records.set(student.id,{
   reports:createReports(student),workingReport:createWorkingReport(student),ixl:createIXL(student),
   core:createCore(student),fp:createFP(student)
  });
 }
 return records;
}
export const academicFor=(records,studentId)=>records.get(studentId)||{reports:[],ixl:[],core:[],fp:[]};
export function latestAcademic(record,mode='report',subject='Mathematics'){
 if(!record)return null;
 if(mode==='report'){
  const report=record.reports?.[0]||null;
  const entry=report?.subjects.find(x=>x.subject===subject)||null;
  return report&&entry?{...entry,label:report.year,grade:report.grade,framework:report.framework}:null;
 }
 const item=record[mode]?.at(-1)||null;
 if(!item||mode==='ixl'&&(!Number.isFinite(item.level)||item.status==='not-completed'))return null;
 return {...item,label:item.date,
  value:mode==='ixl'?String(item.scoreLabel||item.level):mode==='core'?item.correct+'/'+item.assessed:item.level};
}
export function academicCoverage(students,records,mode='report',subject='Mathematics'){
 const eligible=(students||[]).filter(student=>academicModesFor(student.grade).includes(mode));
 const available=eligible.filter(student=>latestAcademic(academicFor(records,student.id),mode,subject));
 return {eligible:eligible.length,available:available.length};
}
