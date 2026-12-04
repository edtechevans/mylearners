/**
 * AISG Board Climate & Wellbeing — curated, school-level survey aggregates.
 * Source: AISG_SurveyData (48)(1).xlsx, supplied 4 November 2026.
 * No respondent names, emails, free-text answers, or individual records.
 *
 * Calculation: for each window, respondent (case-insensitive trimmed email), and
 * exact survey question, count one valid response polarity. "Somewhat Agree" and
 * "Strongly Agree" are favourable; "Somewhat Disagree" and "Strongly Disagree"
 * are not. Repeated responses in the same polarity count once; contradictory
 * polarities and answers outside the four-point scale are excluded.
 * Historical Fall 2025 caregiver items are deliberately not used: that export
 * mixes incompatible response scales for the same question.
 */
const W = Object.freeze({f25:'Fall 2025',s26:'Spring 2026',f26:'Fall 2026'});
const point=(window,favourable,respondents)=>Object.freeze({window:W[window],favourable,respondents});
const item=(id,audience,statement,question,rows)=>Object.freeze({
 id,audience,statement,question,points:Object.freeze(rows.map(([w,f,n])=>point(w,f,n)))
});
export const CLIMATE_METRICS=Object.freeze({
 g35Belong:item('g35Belong','G3–5 students','Feel they belong at AISG',
  'I feel like I belong at AISG.',[['f25',155,183],['s26',186,212],['f26',191,208]]),
 g612Belong:item('g612Belong','G6–12 students','Feel a sense of belonging',
  'I feel a sense of belonging at AISG.',[['f25',375,434],['s26',302,341],['f26',301,338]]),
 g612Trusted:item('g612Trusted','G6–12 students','Have a trusted adult for support',
  'I have an adult at AISG I can go to for support. (Trusted Adult.)',
  [['f25',285,433],['s26',294,341],['f26',313,336]]),
 g35Trusted:item('g35Trusted','G3–5 students','Have an adult they can ask for help',
  'I have an adult at AISG I can go to if I need help.',
  [['s26',188,212],['f26',187,211]]),
 g35Excited:item('g35Excited','G3–5 students','Are excited about their learning',
  'I feel excited about my learning at AISG.',
  [['f25',144,183],['s26',184,213],['f26',188,211]]),
 g612Interested:item('g612Interested','G6–12 students','Are interested in their classes',
  'I am interested in my classes.',
  [['f25',280,434],['s26',270,340],['f26',276,334]]),
 g35TeacherRespect:item('g35TeacherRespect','G3–5 students','Feel respected by their teachers',
  'My teachers treat me with respect.',
  [['f25',170,183],['s26',204,213],['f26',205,211]]),
 g612TeacherRespect:item('g612TeacherRespect','G6–12 students','Feel respected by their teachers',
  'My teachers treat me with respect.',
  [['f25',396,434],['s26',317,341],['f26',314,337]]),
 fGrowth:item('fGrowth','Faculty','Feel supported in their professional growth',
  'AISG supports my growth as a teacher.',
  [['f25',84,93],['s26',88,91],['f26',64,65]]),
 fRespect:item('fRespect','Faculty','See respectful student–teacher relationships',
  'Relationships between teachers and students are respectful.',
  [['f25',80,92],['s26',87,91],['f26',62,63]]),
 fStudentSupport:item('fStudentSupport','Faculty','See students supporting one another',
  'Students support each other positively in their interactions.',
  [['f25',67,92],['s26',79,91],['f26',58,65]]),
 cWelcome:item('cWelcome','Caregivers','Feel welcomed by AISG',
  'AISG is welcoming to caregivers.',
  [['s26',137,138],['f26',93,93]]),
 cBelong:item('cBelong','Caregivers','Feel a sense of community belonging',
  'I feel a sense of belonging within the AISG community.',
  [['s26',134,138],['f26',89,93]]),
 cChildSafe:item('cChildSafe','Caregivers','Say their child feels safe at AISG',
  'My child feels safe at AISG.',
  [['s26',134,136],['f26',93,93]]),
 cActivities:item('cActivities','Caregivers','Feel activities match their child’s interests',
  'The activities offered at AISG match my child’s interests.',
  [['s26',129,136],['f26',92,93]])
});
export const CLIMATE_SOURCE='AISG Climate & Wellbeing Survey · Fall 2025, Spring 2026, Fall 2026';
export function climatePercentage(response){
 return response&&response.respondents>0?Math.round(response.favourable/response.respondents*1000)/10:null;
}
export function climateSummary(id){
 const m=CLIMATE_METRICS[id];
 if(!m)return null;
 const latest=m.points.at(-1),previous=m.points.length>1?m.points.at(-2):null;
 const percentage=climatePercentage(latest),previousPercentage=climatePercentage(previous);
 const change=percentage!==null&&previousPercentage!==null?
  Math.round((latest.favourable/latest.respondents-previous.favourable/previous.respondents)*1000)/10:null;
 return {metric:m,latest,previous,percentage,previousPercentage,change};
}
export function climateIsSafeToPublish(id){
 const metric=CLIMATE_METRICS[id];
 return !!metric&&metric.points.every(p=>Number.isInteger(p.favourable)&&
  Number.isInteger(p.respondents)&&p.respondents>=20&&
  p.favourable>=0&&p.favourable<=p.respondents);
}

/** Fall 2026 four-point response counts, reconciled against the exact Board item
 * denominators and favourable numerators using the published, privacy-thresholded
 * Climate & Wellbeing distributions, pinned to the original 65-faculty snapshot:
 * https://github.com/edtechevans/climate/blob/f6ca416da3175c1e213998a80f3a0beb62f61451/data/distributions.json.
 * Order: Strongly Agree, Somewhat Agree, Somewhat Disagree, Strongly Disagree.
 * Student and faculty distributions reconcile with the full Board item counts.
 * Caregiver distributions cover reportable single-grade-band responses only;
 * keep them separate, explicitly label coverage, never infer excluded answers.
 */
const LATEST_RESPONSE_COUNTS=Object.freeze({
 g35Belong:Object.freeze([124,67,12,5]),
 g612Belong:Object.freeze([84,217,29,8]),
 g612Trusted:Object.freeze([142,171,16,7]),
 g35Trusted:Object.freeze([131,56,14,10]),
 g35Excited:Object.freeze([93,95,17,6]),
 g612Interested:Object.freeze([64,212,52,6]),
 g35TeacherRespect:Object.freeze([156,49,4,2]),
 g612TeacherRespect:Object.freeze([141,173,21,2]),
 fGrowth:Object.freeze([39,25,1,0]),
 fRespect:Object.freeze([28,34,1,0]),
 fStudentSupport:Object.freeze([11,47,6,1])
});
const CAREGIVER_REPORTABLE_COUNTS=Object.freeze({
 cWelcome:Object.freeze([65,26,0,0]),
 cBelong:Object.freeze([46,40,4,0]),
 cChildSafe:Object.freeze([63,25,0,0]),
 cActivities:Object.freeze([50,39,1,0])
});
export const CLIMATE_RESPONSE_LABELS=Object.freeze(['Strongly Agree','Somewhat Agree','Somewhat Disagree','Strongly Disagree']);
export function climateResponseBreakdown(id){
 const subset=Object.hasOwn(CAREGIVER_REPORTABLE_COUNTS,id),counts=subset?CAREGIVER_REPORTABLE_COUNTS[id]:LATEST_RESPONSE_COUNTS[id],latest=CLIMATE_METRICS[id]?.points.at(-1);
 if(!counts||!latest||latest.window!=='Fall 2026'||!climateIsSafeToPublish(id)||counts.length!==4||counts.some(n=>!Number.isInteger(n)||n<0))return null;
 const n=counts.reduce((a,b)=>a+b,0),positive=counts[0]+counts[1];
 if(n<20||n>latest.respondents||positive>latest.favourable||n-positive>latest.respondents-latest.favourable)return null;
 if(!subset&&(n!==latest.respondents||positive!==latest.favourable))return null;
 return counts.map((count,i)=>({label:CLIMATE_RESPONSE_LABELS[i],count,percentage:100*count/n}));
}
