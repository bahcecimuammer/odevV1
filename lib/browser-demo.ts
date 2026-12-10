import {demoRoles,type DemoRole} from "./demo-roles";
import {parseRoster,rosterLimit} from "./roster";

const sessionKey="odev.demo.role.v1", dataKey="odev.demo.data.v1";
type Row=Record<string,string>;
type Data={classes:Row[],tasks:Row[],pupils:Row[],marks:Row[]};

function seed():Data{
 const cid="ornek",task="izin";
 return {classes:[{id:cid,name:"5/A Deneme"}],
   pupils:[["ece","Ece Örnek"],["deniz","Deniz Örnek"]].map(([id,name])=>({id,name,cid,student:id+"@example.invalid",parent:id+".veli@example.invalid"})),
   tasks:[{id:task,cid,subject:"Bilişim Teknolojileri",title:"Dijital ortamda izin",detail:"Bir arkadaşının fotoğrafını paylaşmadan önce nasıl izin istersin? Örnek bir mesaj yaz.",due:new Date(Date.now()+7*86400000).toISOString().slice(0,10)}],
   marks:["parent","student"].map(role=>({task,pupil:"deniz",role}))};
}
export function openDemo(role:DemoRole,username:unknown,password:unknown){
 if(demoRoles[role]?.username!==username||password!=="1234")throw Error("Demo kullanıcı adı veya şifresi hatalı.");
 sessionStorage.setItem(sessionKey,role);
}
export function closeDemo(){sessionStorage.removeItem(sessionKey)}
function view(d:Data,r:DemoRole){
 const name=demoRoles[r].name+" · Tarayıcı demosu";
 if(r==="teacher")return {...d,name};
 const pupils=d.pupils.filter(p=>p.id==="ece").map(({id,cid,name})=>({id,cid,name}));
 const cid=pupils[0]?.cid;
 return {name,pupils,classes:d.classes.filter(c=>c.id===cid),tasks:d.tasks.filter(t=>t.cid===cid),marks:d.marks.filter(m=>m.pupil==="ece"&&cid)};
}
function change(d:Data,r:DemoRole,b:Row & {checked?:boolean}){
 const {action,cid,task,pupil}=b;
 if(b.role!==r)throw Error("Bu rol için giriş yapın.");
 if(action==="mark"||action==="review"){
   const p=d.pupils.find(p=>p.id===pupil),t=d.tasks.find(t=>t.id===task);
   if(!p||!t||t.cid!==p.cid||typeof b.checked!=="boolean"||(r==="teacher"?action!=="review"||p.cid!==cid:action!=="mark"||pupil!=="ece"))throw Error("Bu ödev için işlem yapılamadı.");
   d.marks=d.marks.filter(m=>!(m.task===task&&m.pupil===pupil&&m.role===r));
   if(b.checked)d.marks.push({task,pupil,role:r});return {ok:true};
 }
 if(r!=="teacher")throw Error("Öğretmen girişi gerekiyor.");
 const id=crypto.randomUUID(),name=b.name?.trim();
 if(action==="class"){
   if(!name||name.length>60)throw Error("Sınıf adını kontrol edin.");
   d.classes.push({id,name});return {id};
 }
 if(!d.classes.some(c=>c.id===cid))throw Error("Sınıf seçin.");
 if(action==="removePupil"){
   if(!d.pupils.some(p=>p.cid===cid&&p.id===pupil))throw Error("Öğrenci bulunamadı.");
   d.pupils=d.pupils.filter(p=>p.id!==pupil);d.marks=d.marks.filter(m=>m.pupil!==pupil);return {ok:true};
 }
 if(action==="task"){
   const {subject,title,detail,due}=b;
   if(!subject?.trim()||!title?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(due))throw Error("Ödev bilgilerini kontrol edin.");
   d.tasks.push({id,cid,subject,title,detail:detail||"",due});return {ok:true};
 }
 if(action==="pupil"||action==="bulkPupils"){
   const rows=parseRoster(action==="pupil"?[name,b.student,b.parent].join(";"):b.input);
   if(!rows.length||rows.length>rosterLimit||rows.some(p=>p.error))throw Error("Öğrenci listesini kontrol edin.");
   let added=0;
   for(const {name,student,parent} of rows){
     if(d.pupils.some(p=>p.cid===cid&&p.student===student))continue;
     d.pupils.push({id:crypto.randomUUID(),cid,name,student,parent});added++;
   }
   if(!added&&action==="pupil")throw Error("Öğrenci zaten kayıtlı.");
   return {added,skipped:rows.length-added};
 }
 throw Error("Geçersiz işlem.");
}
export async function panelFetch(path:string,options?:RequestInit){
 const role=sessionStorage.getItem(sessionKey) as DemoRole|null;
 if(!role||!Object.hasOwn(demoRoles,role))return fetch(path,options);
 const body=options?.body?JSON.parse(String(options.body)):null;
 if(path==="/api/account"&&body?.action==="logout"){closeDemo();return Response.json({ok:true})}
 if(!body&&new URL(path,location.origin).searchParams.get("role")!==role)return Response.json({error:"Giriş yapın."},{status:401});
 function run(){
   try{
     const raw=localStorage.getItem(dataKey);
     const data:Data=raw?JSON.parse(raw):seed();
     const result=body?change(data,role!,body):view(data,role!);
     if(body||!raw)localStorage.setItem(dataKey,JSON.stringify(data));
     return Response.json(result);
   }catch(e){return Response.json({error:e instanceof Error?e.message:"Tarayıcı kaydına erişilemedi."},{status:400})}
 }
 return navigator.locks?navigator.locks.request(dataKey,run):run();
}
