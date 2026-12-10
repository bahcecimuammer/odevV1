"use client";
import {useState} from "react";
type Row=Record<string,string>;
export default function ReviewPanel({tasks,pupils,marks,busy,save}:{tasks:Row[],pupils:Row[],marks:Row[],busy:boolean,save:(payload:Record<string,unknown>)=>Promise<void>}){
 const [selection,select]=useState("");
 const task=tasks.find(t=>t.id===selection)||tasks[0];
 const marked=(id:string,role:string)=>marks.some(m=>m.task===task?.id&&m.pupil===id&&m.role===role);
 return <article className="review"><h2>Ödev kontrolü</h2>{!task?<p>Bu sınıfa ödev verdiğinizde burada görünür.</p>:<>
 <label>Kontrol edilecek ödev<select value={task.id} onChange={e=>select(e.target.value)}>{tasks.map(t=><option value={t.id} key={t.id}>{t.subject} · {t.title}</option>)}</select></label>
 <p>{pupils.length} öğrenciden {pupils.filter(p=>marked(p.id,"teacher")).length} öğrencinin ödevi öğretmen tarafından kontrol edildi.</p>
 <div className="bulk-preview"><table><thead><tr>{["Öğrenci","Ödev durumu","Veli kontrolü","Öğretmen kontrolü"].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{pupils.map(p=><tr key={p.id}><th scope="row">{p.name}</th><td>{marked(p.id,"student")?"Tamamlandı":"Bekliyor"}</td><td>{marked(p.id,"parent")?"Kontrol edildi":"Bekliyor"}</td><td><label className="inline"><input type="checkbox" disabled={busy} checked={marked(p.id,"teacher")} onChange={e=>save({action:"review",pupil:p.id,task:task.id,checked:e.target.checked})}/>Kontrol ettim<span className="sr-only"> · {p.name}</span></label></td></tr>)}</tbody></table></div>{!pupils.length&&<p>Sınıf listesi boş.</p>}</>}</article>
}
