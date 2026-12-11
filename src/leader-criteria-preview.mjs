/** Structured, viewport-positioned preview; avoids clipping in scrollable tables. */
import {renderMypCriteria} from './subject-grade-tiles.mjs?v=20261211criteria2';
import {courseLabel,teacherLabel,courseDetail} from './leader-course-details.mjs';
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
export function criteriaPreviewAttributes(item,homeroom=''){
 const label=courseDetail(item,homeroom);
 if(!renderMypCriteria(item))return 'title="'+esc(label)+'" aria-label="'+esc(label)+'"';
 const payload={subject:courseLabel(item),teacher:teacherLabel(item,homeroom),value:item.value,framework:item.framework,mypBestFit:item.mypBestFit,provisional:item.provisional,criteria:item.criteria};
 return 'data-leader-criteria="'+esc(JSON.stringify(payload))+'" aria-label="'+esc(label)+'"';
}
export function criteriaPreviewMarkup(item){
 return '<div class="leader-criteria-heading"><div><strong>'+esc(item.subject)+'</strong><small>'+esc(item.teacher)+'</small></div><b>'+esc(item.value??'—')+(item.provisional?'*':'')+'</b></div><div class="leader-criteria-label">MYP CRITERIA · OUT OF 8</div>'+renderMypCriteria(item)+(item.provisional?'<small class="leader-criteria-note">* Projected best fit · missing criteria are not zero.</small>':'');
}
export function installLeaderCriteriaPreview(root){
 const doc=root?.ownerDocument,win=doc?.defaultView;
 if(!doc?.addEventListener||!win?.addEventListener||!root?.addEventListener)return {dismiss(){}};
 const selector='[data-leader-criteria]';
 let active=null,popup=null,pinned=false;
 function dismiss(){if(popup)popup.remove();if(active)active.removeAttribute('aria-describedby');popup=null;active=null;pinned=false;}
 function position(){if(!popup||!active)return;if(!active.isConnected){dismiss();return}const r=active.getBoundingClientRect(),p=popup.getBoundingClientRect();if(r.bottom<=0||r.top>=win.innerHeight||r.right<=0||r.left>=win.innerWidth){dismiss();return}const left=Math.max(8,Math.min(r.left,win.innerWidth-p.width-8));const top=r.bottom+p.height+10<=win.innerHeight?r.bottom+7:Math.max(8,r.top-p.height-7);popup.style.left=left+'px';popup.style.top=top+'px';}
 function show(target,lock=false){if(active===target&&popup){if(lock)pinned=true;return}dismiss();let item;try{item=JSON.parse(target.dataset.leaderCriteria)}catch{return}active=target;pinned=lock;popup=doc.createElement('div');popup.id='leader-criteria-preview';popup.className='leader-criteria-preview';popup.setAttribute('role','tooltip');popup.innerHTML=criteriaPreviewMarkup(item);doc.body.append(popup);target.setAttribute('aria-describedby',popup.id);position();}
 root.addEventListener('pointerover',ev=>{const t=ev.target.closest?.(selector);if(t&&!pinned&&ev.pointerType!=='touch')show(t);});
 root.addEventListener('pointerout',ev=>{const t=ev.target.closest?.(selector);if(t&&t===active&&!pinned&&!t.contains(ev.relatedTarget)&&doc.activeElement!==t)dismiss();});
 root.addEventListener('focusin',ev=>{const t=ev.target.closest?.(selector);if(t)show(t);});
 root.addEventListener('focusout',ev=>{if(ev.target===active&&!pinned)dismiss();});
 root.addEventListener('click',ev=>{const t=ev.target.closest?.(selector);if(t){if(active===t&&pinned)dismiss();else show(t,true);}});
 doc.addEventListener('pointerdown',ev=>{if(active&&!active.contains(ev.target))dismiss();});
 doc.addEventListener('keydown',ev=>{if(ev.key==='Escape')dismiss();});
 win.addEventListener('resize',position);doc.addEventListener('scroll',position,true);
 return {dismiss};
}
