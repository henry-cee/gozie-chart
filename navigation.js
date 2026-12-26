// Browser history entries mirror UI routes; no prices, secrets or form data
// are serialized into history.state. Android Back traverses these entries.
export class WorkspaceNavigation {
 constructor(history,{epoch,page,onRestore=()=>{},onError=()=>{}}){
  this.history=history;this.epoch=epoch;this.onRestore=onRestore;this.onError=onError;this.sequence=0;this.entries=new Map();this.pending=null;this.enabled=true;
  this.active=this.physical=this.entry(page,null,false,null);
  try{history.replaceState(this.marker(this.active),'')}catch(e){this.enabled=false;onError(e)}
 }
 entry(page,sheet,focus,parent){
  const entry={id:++this.sequence,page,sheet,focus,parent,depth:parent?parent.depth+1:0,snapshot:null};
  this.entries.set(entry.id,entry);return entry;
 }
 marker(entry){return {gozieNavigation:this.epoch,id:entry.id,page:entry.page}}
 isAncestor(ancestor,entry){for(let cursor=entry;cursor;cursor=cursor.parent)if(cursor===ancestor)return true;return false}
 sync(){
  if(!this.enabled||this.pending||this.physical===this.active)return;
  const desired=this.active;let shared=this.physical;
  while(shared&&!this.isAncestor(shared,desired))shared=shared.parent;
  if(!shared)return;
  try{
   if(shared!==this.physical){
    // Browser traversals are asynchronous. Queue logical route changes until
    // the matching popstate arrives, rather than pushing on a stale entry.
    this.pending=shared;this.history.go(shared.depth-this.physical.depth);return;
   }
   const forward=[];for(let cursor=desired;cursor!==shared;cursor=cursor.parent)forward.unshift(cursor);
   for(const entry of forward){this.history.pushState(this.marker(entry),'');this.physical=entry}
   // A new branch discards browser-forward entries, including detached forms.
   for(const [id,entry] of this.entries)if(!this.isAncestor(entry,desired))this.entries.delete(id)
  }catch(e){this.pending=null;this.enabled=false;this.onError(e)}
 }
 move(entry,{restore=false}={}){
  if(!entry||entry===this.active)return false;
  const previous=this.active;this.active=entry;
  if(restore)this.onRestore(entry,previous);
  this.sync();return true;
 }
 push(page,sheet=null,focus=false){
  const previous=this.active;
  if(previous.page===page&&previous.sheet===sheet&&previous.focus===focus)return previous;
  const entry=this.entry(page,sheet,focus,previous);this.move(entry);return entry;
 }
 page(page){
  if(this.active.page===page)return this.active;
  this.dismissSheets();return this.push(page,null,false);
 }
 sheet(name){
  if(this.active.sheet===name)return this.active;
  // Returning via an in-app button to a parent sheet is a Back operation,
  // not another duplicate screen on top of the current one.
  for(let p=this.active.parent;p&&p.page===this.active.page;p=p.parent){if(!p.sheet)break;if(p.sheet===name){this.move(p);return p}}
  return this.push(this.active.page,name,this.active.focus);
 }
 nativeSearchResult(){
  if(this.active.sheet!=='symbols')return this.page('chart');
  // The actual chart is a child of Search, not a dismissal of Search.
  // Subsequent tool sheets dismiss back to this chart route, not its picker.
  const entry=this.push('chart',null,this.active.page==='chart'&&this.active.focus);
  entry.nativeResult=true;return entry;
 }
 dismissSheets(){
  let target=this.active;
  while(target.sheet&&target.parent)target=target.parent;
  return this.move(target);
 }
 back(){return this.active.parent?this.move(this.active.parent,{restore:true}):false}
 toggleFocus(){
  if(this.active.focus&&!this.active.sheet&&this.active.parent&&this.active.parent.page===this.active.page&&!this.active.parent.focus)return this.move(this.active.parent,{restore:true});
  const previous=this.active;const entry=this.push(previous.page,null,!previous.focus);
  if(entry!==previous)this.onRestore(entry,previous);return entry!==previous;
 }
 pop(marker){
  if(!marker?.gozieNavigation)return false;
  let entry=marker.gozieNavigation===this.epoch?this.entries.get(marker.id):null;
  if(!entry){
   // A browser refresh loses detached DOM snapshots, but old app history
   // still identifies its page. Restore the page rather than a stale form.
   const previous=this.active;const page=['chart','watchlist','me'].includes(marker.page)?marker.page:previous.page;
   this.pending=null;this.entries.clear();this.active=this.physical=this.entry(page,null,false,null);
   try{this.history.replaceState(this.marker(this.active),'')}catch(e){this.enabled=false;this.onError(e)}
   this.onRestore(this.active,previous);return true;
  }
  const pending=this.pending;this.pending=null;this.physical=entry;
  if(pending===entry){this.sync();return true}
  const previous=this.active;this.active=entry;this.onRestore(entry,previous);return true;
 }
}
