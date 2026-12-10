import {NextRequest} from "next/server";
import {randomUUID} from "node:crypto";
import {sameOrigin,database,current,json,failure,type Account} from "../../../lib/server";
import {parseRoster,rosterLimit} from "../../../lib/roster";
export const runtime="nodejs";
export const dynamic="force-dynamic";
async function prepareDemo(owner:string){
 const cid="sample-class:"+owner,task="sample-task:"+owner;
 const sql=database();
 if((await sql`SELECT 1 FROM odev.classes WHERE id=${cid}`).length)return;
 await sql.begin(async tx=>{
   const created=await tx`INSERT INTO odev.classes VALUES(${cid},${owner},'5/A Deneme') ON CONFLICT DO NOTHING RETURNING id`;
   if(!created.length)return;
   for(const [key,name] of [["ece","Ece Örnek"],["deniz","Deniz Örnek"]]){
     await tx`INSERT INTO odev.pupils VALUES(${cid+key},${cid},${name},${key+"@example.invalid"},${key+".veli@example.invalid"})`;
   }
   await tx`INSERT INTO odev.tasks VALUES(${task},${cid},'Bilişim Teknolojileri','Dijital ortamda izin','Bir arkadaşının fotoğrafını paylaşmadan önce nasıl izin istersin? Örnek bir mesaj yaz.',current_date+7)`;
   for(const role of ["student","parent"])await tx`INSERT INTO odev.marks VALUES(${task},${cid+"deniz"},${cid},${role})`;
 });
}
function pupilFilter(account:Account){
 const sql=database();
 if(account.demo_owner)return sql`p.id=${"sample-class:"+account.demo_owner+"ece"}`;
 const col=account.role==="parent"?sql`p.parent`:sql`p.student`;
 return sql`${col}=${account.email} AND c.teacher NOT LIKE 'demo-teacher:%'`;
}
export async function GET(req:NextRequest){
 try{
   const a=await current(req);if(!a||req.nextUrl.searchParams.get("role")!==a.role)return failure("Giriş yapın.",401);
   if(a.demo_owner)await prepareDemo(a.demo_owner);
   const sql=database(),teacher=a.role==="teacher";
   const scope=teacher?sql`c.teacher=${a.uid}`:sql`EXISTS(SELECT 1 FROM odev.pupils p WHERE p.cid=c.id AND ${pupilFilter(a)})`;
   const roster=teacher?sql`c.teacher=${a.uid}`:pupilFilter(a);
   const [classes,pupils,tasks,marks]=await Promise.all([
     sql`SELECT c.id,c.name FROM odev.classes c WHERE ${scope} ORDER BY c.name,c.id`,
     sql`SELECT p.id,p.cid,p.name ${teacher?sql`,p.student,p.parent`:sql``} FROM odev.pupils p JOIN odev.classes c ON c.id=p.cid WHERE ${roster} ORDER BY p.name,p.id`,
     sql`SELECT t.id,t.cid,t.title,t.subject,t.detail,to_char(t.due,'YYYY-MM-DD') AS due FROM odev.tasks t JOIN odev.classes c ON c.id=t.cid WHERE ${scope} ORDER BY t.due,t.title`,
     sql`SELECT m.task,m.pupil,m.role FROM odev.marks m JOIN odev.pupils p ON p.id=m.pupil JOIN odev.classes c ON c.id=p.cid WHERE ${roster}`
   ]);
   return json({name:a.name,classes,pupils,tasks,marks});
 }catch{return failure("Panel verileri alınamadı. Veritabanı kurulumunu kontrol edin.",503)}
}
export async function POST(req:NextRequest){
 if(!sameOrigin(req))return failure("İstek doğrulanamadı.",403);
 try{
   const a=await current(req);if(!a)return failure("Giriş yapın.",401);
   const b=await req.json().catch(()=>null);if(!b||b.role!==a.role)return failure("İşlem doğrulanamadı.",403);
   const sql=database(),str=(k:string)=>typeof b[k]==="string"?b[k].trim():"",cid=str("cid"),name=str("name");
   if(b.action==="mark"||b.action==="review"){
     const teacher=a.role==="teacher",pupil=str("pupil"),task=str("task");
     if(typeof b.checked!=="boolean"||teacher!==(b.action==="review"))return failure("Geçersiz işaretleme.",403);
     const scope=teacher?sql`c.id=${cid} AND c.teacher=${a.uid}`:pupilFilter(a);
     const eligible=sql`SELECT t.id AS task,p.id AS pupil,c.id AS cid FROM odev.tasks t JOIN odev.classes c ON c.id=t.cid JOIN odev.pupils p ON p.cid=c.id WHERE t.id=${task} AND p.id=${pupil} AND ${scope}`;
     const rows=await sql`${eligible}`;if(!rows.length)return failure("Bu kayda erişiminiz yok.",403);
     if(b.checked)await sql`INSERT INTO odev.marks SELECT e.task,e.pupil,e.cid,${a.role} FROM (${eligible}) e ON CONFLICT DO NOTHING`;
     else await sql`DELETE FROM odev.marks m USING (${eligible}) e WHERE m.pupil=e.pupil AND m.task=e.task AND m.role=${a.role}`;
     return json({ok:true});
   }
   if(a.role!=="teacher")return failure("Öğretmen girişi gerekiyor.",403);
   if(b.action==="class"){
     if(!name||name.length>60)return failure("Sınıf adı 1–60 karakter olmalı.");
     const id=randomUUID();await sql`INSERT INTO odev.classes VALUES(${id},${a.uid},${name})`;return json({id});
   }
   if(!(await sql`SELECT id FROM odev.classes WHERE id=${cid} AND teacher=${a.uid}`).length)return failure("Sınıf erişimi yok.",403);
   if(b.action==="removePupil"){
     const rows=await sql`DELETE FROM odev.pupils WHERE cid=${cid} AND id=${str("pupil")} RETURNING id`;
     return rows.length?json({ok:true}):failure("Öğrenci bulunamadı.",404);
   }
   if(b.action==="task"){
     const title=str("title"),detail=str("detail"),subject=str("subject"),due=str("due");
     if(!title||title.length>160||!subject||subject.length>80||detail.length>3000||!/^\d{4}-\d{2}-\d{2}$/.test(due)||isNaN(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due)return failure("Ödev bilgilerini kontrol edin.");
     await sql`INSERT INTO odev.tasks VALUES(${randomUUID()},${cid},${subject},${title},${detail},${due})`;return json({ok:true});
   }
   if(b.action==="pupil"||b.action==="bulkPupils"){
     const bulk=b.action==="bulkPupils";
     if(!bulk&&[name,str("student"),str("parent")].some(v=>/[;\t\r\n]/.test(v)))return failure("Öğrenci bilgileri geçersiz.");
     const input=bulk?b.input:[name,str("student"),str("parent")].join(";");
     if(typeof input!=="string"||input.length>150000)return failure("Liste çok uzun.");
     const rows=parseRoster(input);
     if(!rows.length||rows.length>rosterLimit)return failure("1–200 öğrenci girin.");
     const invalid=rows.find(r=>r.error);if(invalid)return failure(invalid.line+". satır: "+invalid.error);
     const records=rows.map(r=>({id:randomUUID(),cid,name:r.name,student:r.student,parent:r.parent}));
     const added=await sql`INSERT INTO odev.pupils ${sql(records,"id","cid","name","student","parent")} ON CONFLICT(cid,student) DO NOTHING RETURNING id`;
     if(!bulk&&!added.length)return failure("Öğrenci zaten kayıtlı.");
     return json({added:added.length,skipped:records.length-added.length});
   }
   return failure("Geçersiz işlem.");
 }catch{return failure("Kayıt işlemi tamamlanamadı.",503)}
}
