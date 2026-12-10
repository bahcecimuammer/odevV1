import {NextRequest} from "next/server";
import {sameOrigin,cookieOptions,database,digest,failure,isRole,json,randomToken,type Account} from "../../../lib/server";
import {demoRoles} from "../../../lib/demo-roles";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 if(!sameOrigin(req))return failure("İstek doğrulanamadı.",403);
 const b=await req.json().catch(()=>null);
 const old=req.cookies.get("odev_session")?.value;
 try{
   if(b?.action==="logout"){
     if(old)await database()`DELETE FROM odev.sessions WHERE token=${digest(old)}`;
     const r=json({ok:true});r.cookies.delete("odev_session");return r;
   }
   if(!b||!isRole(b.role)||typeof b.password!=="string"||b.password.length>256)return failure("Giriş bilgilerini kontrol edin.");
   let account:Account;
   let demoKey:string|undefined;
   if(b.action==="demo"){
     const profile=demoRoles[b.role as keyof typeof demoRoles];
     if(b.username!==profile.username||b.password!=="1234")return failure("Demo kullanıcı adı veya şifresi hatalı.",401);
     const stored=req.cookies.get("odev_demo")?.value;
     demoKey=stored&&/^[a-f0-9]{64}$/.test(stored)?stored:randomToken();
     const owner="demo-teacher:"+digest(demoKey);
     account={uid:b.role==="teacher"?owner:owner+":"+b.role,email:"",name:profile.name,role:b.role,demo_owner:owner};
   }else{
     if(!["signup","login"].includes(b.action))return failure("Geçersiz işlem.");
     const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
     if(!url||!key)return failure("Supabase giriş ayarları eksik.",503);
     const email=typeof b.email==="string"?b.email.trim().toLowerCase():"",name=typeof b.name==="string"?b.name.trim():"";
     if(!email||email.length>254||!b.password)return failure("E-posta ve şifre girin.");
     const signup=b.action==="signup";
     if(signup&&(!name||name.length>100||b.password.length<12))return failure("Ad soyad ve en az 12 karakterlik şifre girin.");
     const upstream=await fetch(url.replace(/\/$/,"")+"/auth/v1/"+(signup?"signup":"token?grant_type=password"),{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({email,password:b.password,...(signup?{data:{name}}:{})}),cache:"no-store"});
     const payload=await upstream.json();
     if(!upstream.ok)return failure(upstream.status===429?"Çok fazla istek. Biraz sonra tekrar deneyin.":signup?"Kayıt tamamlanamadı. E-posta ve şifre bilgilerinizi kontrol edin.":"E-posta ve şifrenizi kontrol edin. Önce e-posta adresinizi doğrulayın.",upstream.status===429?429:400);
     if(signup)return json({message:"Kayıt isteğiniz alındı. E-postanızdaki doğrulama bağlantısını açıp şifrenizle giriş yapın."});
     const user=payload.user;
     if(!user?.email_confirmed_at||!user?.id||user.email?.toLowerCase()!==email)return failure("E-posta adresinizi doğrulayın.",403);
     account={uid:user.id,email,name:typeof user.user_metadata?.name==="string"?user.user_metadata.name:email,role:b.role,demo_owner:null};
   }
   const sql=database(),token=randomToken();
   await sql.begin(async tx=>{
     await tx`DELETE FROM odev.sessions WHERE expires<=now() OR token=${old?digest(old):""}`;
     await tx`INSERT INTO odev.sessions VALUES(${digest(token)},${account.uid},${account.email},${account.name},${account.role},${account.demo_owner},now()+interval '1 day')`;
   });
   const response=json({ok:true});
   response.cookies.set("odev_session",token,{...cookieOptions,maxAge:86400});
   if(demoKey)response.cookies.set("odev_demo",demoKey,{...cookieOptions,maxAge:2592000});
   return response;
 }catch{return failure("Hesap servisine erişilemedi. Sunucunun Supabase ayarlarını ve veritabanı kurulumunu kontrol edin.",503)}
}
