"use client";
import {useEffect,useState, type FormEvent} from "react";

import {demoRoles,type DemoRole} from "../lib/demo-roles";
import {openDemo,closeDemo} from "../lib/browser-demo";
import {Eye,EyeOff} from "lucide-react";
export default function AccountForm({role,done}:{role:string,done:()=>void}){
  const profile=demoRoles[role as DemoRole];
  const [demo,setDemo]=useState(false);
  const [signup,S]=useState(false),[email,E]=useState(""),[name,N]=useState(""),[busy,B]=useState(false),[error,F]=useState(""),[visible,V]=useState(false);
  const [notice,notify]=useState("");
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget);
    if(signup&&f.get("password")!==f.get("again")){F("İki şifre aynı olmalı.");return}
    B(true);F("");notify("");
    try{
      if(demo){openDemo(role as DemoRole,f.get("username"),f.get("password"));done();return}
      const r=await fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:f.get("username"),action:signup?"signup":"login",role,name,email,password:f.get("password")})});
      const data=await r.json();if(!r.ok)throw Error(data.error);if(data.message){S(false);notify(data.message)}else {closeDemo();done()}
    }catch(e){F(e instanceof Error?e.message:"İşlem tamamlanamadı.")}finally{B(false)}
  }

  useEffect(()=>{const mode=new URLSearchParams(location.search).get("mode");S(mode==="signup");setDemo(mode==="demo")},[]);
  return <section className="account"><div className="switcher" aria-label="Hesap işlemleri">
    {["Şifreyle giriş yap","Üye ol","Demo"].map((label,i)=><button type="button" key={label} disabled={busy} aria-pressed={i===(demo?2:signup?1:0)} onClick={()=>{S(i===1);setDemo(i===2);F("");V(false)}}>{label}</button>)}</div>
    <h2>{demo?"Demo "+profile.label+" girişi":signup?"Hesabınızı oluşturun":"Hesabınıza giriş yapın"}</h2>
    {demo&&<p>Demo verileri bu tarayıcıda saklanır. Deneme şifresi: <strong>1234</strong></p>}
    {error&&<p role="alert">{error}</p>}
    {notice&&<p role="status">{notice}</p>}
    <form key={demo?"demo":String(signup)} onSubmit={submit}>
      {signup&&<label>Ad soyad<input autoComplete="name" required maxLength={100} value={name} onChange={e=>N(e.target.value)}/></label>}
      {demo?<label>Kullanıcı adı<input required name="username" defaultValue={profile.username} autoComplete="username"/></label>:<label>E-posta adresi<input required onChange={e=>E(e.target.value)} type="email" autoComplete="username" value={email}/></label>}
      <label>Şifre<span className="pass"><input name="password" required maxLength={256} minLength={signup?6:1} type={visible?"text":"password"} autoComplete={signup?"new-password":"current-password"} aria-describedby={signup?"password-help":undefined}/><button aria-label={visible?"Şifreyi gizle":"Şifreyi göster"} type="button" onClick={()=>V(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></span></label>
      {signup&&<><span id="password-help">En az 6 karakter kullanın.</span><label>Şifre tekrar<input name="again" type={visible?"text":"password"} autoComplete="new-password" required maxLength={256}/></label></>}
      <button disabled={busy}>{busy?"Lütfen bekleyin…":signup?"Üye ol":"Giriş yap"}</button>
    </form>
  </section>
}
