/** Synthetic course/enrolment attribution for the public demonstration ONLY.
 * Retain the subject group, grade, and existing criteria. No live AISG timetable,
 * faculty identities, or real course enrolments are represented.
 */
import {gradeNumber,hash} from './data.mjs';
const DP_COURSES=Object.freeze({
 'Language & Literature':['English A: Language & Literature SL','English A: Language & Literature HL'],
 'Mathematics':['Mathematics AA SL','Mathematics AA HL','Mathematics AI SL','Mathematics AI HL'],
 'Sciences':['Biology SL','Biology HL','Chemistry SL','Chemistry HL','Physics SL','Physics HL'],
 'Individuals & Societies':['Economics SL','Economics HL','History SL','History HL','Psychology SL','Psychology HL','Global Politics SL','Global Politics HL'],
 'Language Acquisition':['Mandarin B SL','Mandarin B HL','Spanish B SL','Spanish ab initio SL','English B HL'],
 'Arts / Elective':['Visual Arts SL','Visual Arts HL','Theatre SL','Theatre HL','Computer Science SL','Computer Science HL']
});
const MYP_COURSES=Object.freeze({'Language & Literature':['English Language & Literature'],'Language Acquisition':['Mandarin Language Acquisition','Spanish Language Acquisition','French Language Acquisition'],'Sciences':['Integrated Sciences']});
const DEMO_TEACHERS=Object.freeze({
 'Language & Literature':['Alex Morgan','Mina Park'],
 'Mathematics':['Jordan Bennett','Priya Shah'],
 'Sciences':['Robin Chen','Samira Patel'],
 'Individuals & Societies':['Casey Martin','Elena Rossi'],
 'Language Acquisition':['Avery Lin','Lucia Costa'],
 'Arts / Elective':['Taylor Kim','Nora Silva'],
 'Arts':['Taylor Kim','Nora Silva'],
 'Design':['Jamie Novak','Riley Walker'],
 'Physical & Health Education':['Cameron Davis','Skyler Lee']
});
export function demoCourseAssignment(student,subject){
 const grade=gradeNumber(student.grade);
 if(grade<6)return {};
 const choices=(grade>=11?DP_COURSES:MYP_COURSES)[subject]||[subject];
 const course=choices[hash(student.id+'|'+subject+'|course-v1')%choices.length];
 const roster=DEMO_TEACHERS[subject]||['Drew Morgan','Reese Chen'];
 const index=hash(student.classId+'|'+course+'|teacher-v1')%roster.length;
 return {course,teacherName:roster[index],teacherId:'demo-course:'+roster[index],courseAssignmentSimulated:true};
}
export const courseLabel=item=>item?.course||item?.subject||'Subject';
export const teacherLabel=(item,homeroom='')=>item?.teacherName|| (homeroom?'Homeroom: '+homeroom:'Teacher not recorded');
export const matchesCourse=(item,subject)=>subject==='all'||item?.subject===subject||item?.course===subject;
export function criteriaText(item){
 if(Array.isArray(item?.criteria)&&item.criteria.length){
  const scores=new Map(item.criteria.map(x=>[x.criterion,x.score]));
  return ['A','B','C','D'].map(k=>{const v=scores.get(k);return k+': '+(v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))?v+'/8':'Not assessed')}).join(' · ')+(item.provisional?' · Projected best fit':'');
 }
 return 'Criterion breakdown not available';
}
export function courseDetail(item,homeroom=''){
 return [courseLabel(item),teacherLabel(item,homeroom), 'Grade: '+(item?.value??'Not assessed'),criteriaText(item),item?.courseAssignmentSimulated?'Fictional demo course assignment':''].filter(Boolean).join(' | ');
}
