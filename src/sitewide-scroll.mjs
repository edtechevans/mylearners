/** Keep a single predictable page-scroll path alongside independently wide tables. */
export const VERTICAL_ROSTERS='.explorer-scroll,.insight-scroll,.tablewrap,.roster-desktop,.ux-table-shell';
export const backToTopMarkup=()=>'<button type="button" class="sitewide-back-top" data-sitewide-back-top aria-label="Return to top of page and student tables" hidden><span aria-hidden="true">↑</span> Back to top</button>';
export function resetPageScroll(root,win,doc){
 for(const scroller of root.querySelectorAll(VERTICAL_ROSTERS)){
  if(scroller.scrollTop>0)scroller.scrollTop=0;
 }
 if(doc.scrollingElement)doc.scrollingElement.scrollTop=0;
 win.scrollTo?.({top:0,behavior:'auto'});
}
export function installSitewideScroll(root,onReset=()=>{}){
 const doc=root?.ownerDocument,win=doc?.defaultView;
 if(!doc?.addEventListener||!win?.addEventListener||!root?.addEventListener)return {sync(){}};
 let scheduled=false;
 function sync(){
  const button=root.querySelector('[data-sitewide-back-top]');
  if(!button)return;
  const pageY=Math.max(win.scrollY||0,doc.scrollingElement?.scrollTop||0);
  const deepTable=[...root.querySelectorAll(VERTICAL_ROSTERS)].some(el=>el.scrollTop>160);
  button.hidden=pageY<250&&!deepTable;
 }
 function schedule(){
  if(scheduled)return;
  scheduled=true;
  const update=()=>{scheduled=false;sync()};
  if(win.requestAnimationFrame)win.requestAnimationFrame(update);else update();
 }
 root.addEventListener('scroll',schedule,true);
 win.addEventListener('scroll',schedule,{passive:true});
 win.addEventListener('resize',schedule);
 root.addEventListener('click',event=>{
  if(!event.target.closest?.('[data-sitewide-back-top]'))return;
  onReset();resetPageScroll(root,win,doc);
  root.querySelector('#main')?.focus?.({preventScroll:true});
  sync();
 });
 return {sync};
}
