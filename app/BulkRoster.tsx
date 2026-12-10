"use client";
import {useState} from "react";
import {parseRoster, rosterLimit} from "../lib/roster";
type Props = {className:string, emails:string[], busy:boolean, cancel:()=>void, save:(payload:Record<string,unknown>)=>Promise<void>};
export default function BulkRoster({className, emails, busy, cancel, save}: Props) {
  const [input,setInput] = useState("");
  const rows = parseRoster(input,new Set(emails));
  const ready = rows.filter(r=>!r.exists && !r.error).length;
  const blocked = rows.some(r=>r.error) || rows.length>rosterLimit;
  return <form className="bulk" onSubmit={e=>{e.preventDefault();if(ready && !blocked && !busy)void save({action:"bulkPupils",input})}}>
    <h3>Toplu öğrenci ekle · {className}</h3>
    <label htmlFor="roster">Öğrenci listesi</label>
    <p id="roster-help">Excel’den ad soyad, öğrenci e-postası ve veli e-postası sütunlarını bu sırayla kopyalayıp yapıştırın. Elle girişte sütunları noktalı virgülle ayırabilirsiniz. Her satıra bir öğrenci yazın.</p>
    <textarea id="roster" aria-describedby="roster-help" value={input} disabled={busy} maxLength={150000} onChange={e=>setInput(e.target.value)} rows={5} placeholder="Ad Soyad;Öğrenci e-postası;Veli e-postası"/>
    {rows.length>0 && <><h4>Önizleme</h4><div className="bulk-preview"><table><thead><tr>{["Satır","Ad soyad","Öğrenci e-postası","Veli e-postası","Durum"].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{rows.slice(0,rosterLimit).map(r=><tr key={r.line}><td>{r.line}</td><td>{r.name}</td><td>{r.student}</td><td>{r.parent}</td><td className={r.error?"issue":""}>{r.error || (r.exists?"Zaten kayıtlı · atlanacak":"Eklenecek")}</td></tr>)}</tbody></table></div></>}
    {rows.length>rosterLimit && <p role="alert">Tek seferde en fazla {rosterLimit} öğrenci eklenebilir.</p>}
    <div className="actions"><button disabled={busy||blocked||!ready}>{busy?"Kaydediliyor…":ready?ready+" öğrenciyi ekle":"Öğrencileri ekle"}</button><button type="button" className="secondary" disabled={busy} onClick={cancel}>Vazgeç</button></div>
  </form>
}
