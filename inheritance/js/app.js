const $=s=>document.querySelector(s);let years=defaultYears();
import { Editor, rootCtx, defaultValueCtx, editorViewCtx } from "https://esm.sh/@milkdown/kit/core";
import { commonmark } from "https://esm.sh/@milkdown/kit/preset/commonmark";
import { listener, listenerCtx } from "https://esm.sh/@milkdown/kit/plugin/listener";
import { getMarkdown, setMarkdown } from "https://esm.sh/@milkdown/kit/utils";
const noteEditors={};let loadingNotes=false;const noteSaveTimers={};
function currentYear(){return Math.max(2027,Math.min(2034,new Date().getFullYear()));}
function getYear(y){return years.find(x=>x.year===y)||{year:y,age:"",quran:0,hadith:0,quranDone:0,hadithDone:0,names:0,namesDone:0,quranNotes:""};}
function normalizeYear(x){const quran=Math.max(0,Number(x.quran)||0),hadith=Math.max(0,Number(x.hadith)||0);return{umrahDone:!!x.umrahDone,visitMonths:[...new Set((Array.isArray(x.visitMonths)?x.visitMonths:[]).filter(m=>Number.isInteger(m)&&m>=1&&m<=12))],year:Number(x.year),age:x.age??"",quran,hadith,quranDone:Math.min(quran,Math.max(0,Number(x.quranDone)||0)),hadithDone:Math.min(hadith,Math.max(0,Number(x.hadithDone)||0)),names:Math.min(99,Math.max(0,Number(x.names)||0)),namesDone:Math.min(99,Math.max(0,Number(x.names)||0),Math.max(0,Number(x.namesDone)||0)),archived:!!x.archived,achieved:{quran:!!x.achieved?.quran,hadith:!!x.achieved?.hadith,names:!!x.achieved?.names},quranNotes:String(x.quranNotes||""),hadithNotes:String(x.hadithNotes||""),namesNotes:String(x.namesNotes||"")};}
function renderHome(){const y=currentYear(),d=getYear(y);const month=new Date().getMonth()+1,visited=(d.visitMonths||[]).includes(month);$("#visit-month").textContent=new Intl.DateTimeFormat("ar-SA",{month:"long",calendar:"gregory"}).format(new Date());$("#home-umrah").textContent=d.umrahDone?"0":"1";$("#umrah-status").textContent=d.umrahDone?"تمت العمرة":"متبقي مرة واحدة";$("#umrah-count-button").disabled=!!d.archived||!!d.umrahDone;$("#home-visit").textContent=visited?"0":"1";$("#visit-status").textContent=visited?"تمت زيارة هذا الشهر":"لم تسجل زيارة هذا الشهر";$("#visit-count-button").disabled=!!d.archived||visited;$("#home-year").textContent=$("#plan-year").textContent=y;$("#home-quran-remaining").textContent=Math.max(0,d.quran-d.quranDone).toLocaleString("ar");$("#home-quran-done").textContent=d.quranDone.toLocaleString("ar");$("#home-quran-target").textContent=d.quran.toLocaleString("ar");$("#home-hadith-remaining").textContent=Math.max(0,d.hadith-d.hadithDone).toLocaleString("ar");$("#home-hadith-done").textContent=d.hadithDone.toLocaleString("ar");$("#home-hadith-target").textContent=d.hadith.toLocaleString("ar");$("#quran-count-button").disabled=d.quranDone>=d.quran;$("#hadith-count-button").disabled=d.hadithDone>=d.hadith;$("#home-names-remaining").textContent=Math.max(0,d.names-d.namesDone);$("#home-names-done").textContent=d.namesDone;$("#home-names-target").textContent=d.names;$("#names-count-button").disabled=d.namesDone>=d.names;for(const [field,done,target] of [["quran",d.quranDone,d.quran],["hadith",d.hadithDone,d.hadith],["names",d.namesDone,d.names]]){const fill=$("#"+field+"-progress-fill");if(fill)fill.style.width=(target?Math.min(100,done/target*100):0)+"%";}loadingNotes=true;
for(const field of ["quran","hadith","names"]){const editor=noteEditors[field];if(editor&&!$("#"+field+"-notes").contains(document.activeElement)){const markdown=d[field+"Notes"]||"";if(editor.action(getMarkdown())!==markdown)editor.action(setMarkdown(markdown,{origin:"host"}));}setEditorReadOnly(field,!!d.archived);}
loadingNotes=false;$("#quran-count-button").disabled=!!d.archived||d.quranDone>=d.quran;$("#hadith-count-button").disabled=!!d.archived||d.hadithDone>=d.hadith;$("#names-count-button").disabled=!!d.archived||d.namesDone>=d.names;}
function star(d,field){return d.archived&&d.achieved?.[field]?' <span class="achievement-star" title="تم تحقيق الهدف">★</span>':'';}
function renderTable(){$("#years-table-body").innerHTML="";years.forEach(d=>{const tr=document.createElement("tr");tr.classList.toggle("archived-year",!!d.archived);tr.classList.toggle("current-year",d.year===new Date().getFullYear());tr.innerHTML='<td class="year-cell">'+d.year+'</td><td>'+ (d.age===""?"—":d.age) +'</td><td>'+d.quran+star(d,"quran")+'</td><td>'+d.hadith+star(d,"hadith")+'</td><td>'+d.names+star(d,"names")+'</td><td>'+(d.archived?'مؤرشفة':'<details class="row-menu"><summary class="row-action">⋯ خيارات</summary><button type="button" data-edit-year="'+d.year+'">تعديل</button><button type="button" data-archive-year="'+d.year+'">أرشفة السنة</button></details>')+'</td>';$("#years-table-body").append(tr);});}
function renderStats(){$("#stats-names").textContent=years.reduce((s,x)=>s+Number(x.namesDone||0),0);$("#stats-quran").textContent=years.reduce((s,x)=>s+Number(x.quranDone||0),0).toLocaleString("ar");$("#stats-hadith").textContent=years.reduce((s,x)=>s+Number(x.hadithDone||0),0).toLocaleString("ar");}
function render(){renderHome();renderTable();renderStats();}
function showPage(name){document.querySelectorAll(".page-view").forEach(x=>x.hidden=x.id!=="page-"+name);document.querySelectorAll(".nav-link").forEach(x=>x.classList.toggle("active",x.dataset.page===name));}
let lastUndo=null;function remember(year){lastUndo=structuredClone(getYear(year));$("#undo-button").disabled=false;}
async function updateYear(d){const normalized=normalizeYear(d);await putYear(normalized);years=years.map(x=>x.year===normalized.year?normalized:x);render();}
async function countProgress(field){const d=getYear(currentYear()),doneField=field+"Done";if(d.archived||d[doneField]>=d[field])return;remember(d.year);d[doneField]++;await updateYear(d);}
function openEdit(year){const d=getYear(year);if(d.archived)return;$("#edit-year").value=year;$("#edit-year-title").textContent=year;$("#edit-age").value=d.age;$("#edit-quran").value=d.quran;$("#edit-hadith").value=d.hadith;$("#edit-names").value=d.names;$("#edit-dialog").showModal();}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$("#years-table-body").addEventListener("click",e=>{const b=e.target.closest("[data-edit-year]");if(b)openEdit(Number(b.dataset.editYear));const ar=e.target.closest("[data-archive-year]");if(ar){const y=Number(ar.dataset.archiveYear);if(getYear(y).archived)return;$("#archive-year-title").textContent=y;$("#archive-form").dataset.year=y;$("#archive-form").reset();$("#archive-dialog").showModal();}});
$("#edit-form").addEventListener("submit",async e=>{e.preventDefault();const year=Number($("#edit-year").value),quran=Math.max(0,Number($("#edit-quran").value)||0),hadith=Math.max(0,Number($("#edit-hadith").value)||0);remember(year);const d=getYear(year);if(d.archived)return;d.age=$("#edit-age").value===""?"":Math.max(0,Number($("#edit-age").value)||0);d.quran=quran;d.quranDone=Math.min(quran,d.quranDone);d.hadith=hadith;d.hadithDone=Math.min(hadith,d.hadithDone);d.names=Math.min(99,Math.max(0,Number($("#edit-names").value)||0));d.namesDone=Math.min(d.namesDone,d.names);await updateYear(d);$("#edit-dialog").close();});
$("#close-dialog").addEventListener("click",()=>$("#edit-dialog").close());$("#cancel-edit").addEventListener("click",()=>$("#edit-dialog").close());
$("#quran-count-button").addEventListener("click",()=>countProgress("quran"));$("#hadith-count-button").addEventListener("click",()=>countProgress("hadith"));
function setEditorReadOnly(field,readOnly){
 const editor=noteEditors[field],host=$("#"+field+"-notes");
 host.classList.toggle("editor-readonly",readOnly);
 if(editor)editor.action(ctx=>ctx.get(editorViewCtx).setProps({editable:()=>!readOnly}));
}
function saveEditorNotes(field,markdown){
 if(loadingNotes)return;const y=currentYear(),d=getYear(y);if(d.archived)return;
 d[field+"Notes"]=markdown;years=years.map(x=>x.year===y?d:x);
 $("#save-status").textContent="جارٍ الحفظ...";clearTimeout(noteSaveTimers[field]);
 noteSaveTimers[field]=setTimeout(async()=>{try{const latest=getYear(y);if(latest.archived)return;latest[field+"Notes"]=markdown;await putYear(latest);years=years.map(x=>x.year===y?latest:x);$("#save-status").textContent="تم حفظ الملاحظات بصيغة Markdown.";}catch{$("#save-status").textContent="تعذر حفظ الملاحظات.";}},450);
}
async function initNoteEditors(){
 const labels={quran:"ملاحظات القرآن",hadith:"ملاحظات الحديث",names:"ملاحظات الأسماء الحسنى"};
 for(const field of Object.keys(labels)){
  const host=$("#"+field+"-notes");
  noteEditors[field]=await Editor.make().config(ctx=>{
   ctx.set(rootCtx,host);
   ctx.set(defaultValueCtx,"");
   ctx.get(listenerCtx).markdownUpdated((ctx,markdown,previous)=>{if(markdown!==previous)saveEditorNotes(field,markdown);});
  }).use(commonmark).use(listener).create();
  const editable=host.querySelector(".ProseMirror");
  if(editable){editable.setAttribute("dir","rtl");editable.setAttribute("aria-label",labels[field]);}
 }
}
$("#export-button").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({app:"inheritance-dashboard",version:2,exportedAt:new Date().toISOString(),years},null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="inheritance-backup.json";a.click();URL.revokeObjectURL(url);});
$("#import-button").addEventListener("click",()=>$("#import-file").click());
$("#import-file").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const raw=JSON.parse(await file.text()),list=Array.isArray(raw)?raw:raw.years;if(!Array.isArray(list))throw Error("لم أعثر على بيانات السنوات داخل الملف.");if(!confirm("سيؤدي الاستيراد إلى استبدال البيانات الحالية. هل تريدين المتابعة؟"))return;const base=defaultYears();years=base.map(b=>normalizeYear({...b,...(list.find(v=>Number(v.year)===b.year)||{})}));await replaceYears(years);render();alert("تم استيراد البيانات.");}catch(err){alert("تعذر استيراد الملف: "+err.message);}finally{e.target.value="";}});
$("#names-count-button").addEventListener("click",()=>countProgress("names"));
$("#undo-button").addEventListener("click",async()=>{if(!lastUndo||getYear(lastUndo.year).archived)return;const previous={...lastUndo,quranNotes:getYear(lastUndo.year).quranNotes,hadithNotes:getYear(lastUndo.year).hadithNotes,namesNotes:getYear(lastUndo.year).namesNotes};await updateYear(previous);lastUndo=null;$("#undo-button").disabled=true;});
$("#cancel-archive").addEventListener("click",()=>$("#archive-dialog").close());
$("#archive-form").addEventListener("submit",async e=>{e.preventDefault();const year=Number(e.target.dataset.year),d=getYear(year);if(d.archived)return;const selected=new FormData(e.target);const next={...d,archived:true,achieved:{quran:selected.has("achieved")&&selected.getAll("achieved").includes("quran"),hadith:selected.getAll("achieved").includes("hadith"),names:selected.getAll("achieved").includes("names")}};try{await updateYear(next);if(lastUndo?.year===year){lastUndo=null;$("#undo-button").disabled=true;}$("#archive-dialog").close();}catch(err){alert("تعذر أرشفة السنة: "+err.message);}});
renderTable();renderHome();renderStats();
(async()=>{try{await initNoteEditors();const stored=await getYears(),base=defaultYears();years=base.map(b=>normalizeYear({...b,...(stored.find(x=>x.year===b.year)||{})}));if(!stored.length)await replaceYears(years);render();}catch(err){console.error(err);render();alert("تعذر تحميل محررات الملاحظات أو قاعدة البيانات. أعيدي تحميل الصفحة، وإذا استمر الخطأ أبلغيني.");}})();
$("#umrah-count-button").addEventListener("click",async()=>{const d=getYear(currentYear());if(d.archived||d.umrahDone)return;remember(d.year);await updateYear({...d,umrahDone:true});});
$("#visit-count-button").addEventListener("click",async()=>{const d=getYear(currentYear()),m=new Date().getMonth()+1;if(d.archived||(d.visitMonths||[]).includes(m))return;remember(d.year);await updateYear({...d,visitMonths:[...(d.visitMonths||[]),m]});});


// Theme preference: persisted locally, independent of yearly progress data.
function applyTheme(theme){
 const selected=theme==="nature"?"nature":"night";
 document.body.dataset.theme=selected;
 const picker=$("#theme-select");if(picker)picker.value=selected;
 try{localStorage.setItem("inheritance-dashboard-theme",selected);}catch{}
}
const savedTheme=(()=>{try{return localStorage.getItem("inheritance-dashboard-theme")||"night";}catch{return "night";}})();
applyTheme(savedTheme);
$("#theme-select")?.addEventListener("change",e=>applyTheme(e.target.value));
