import postgres from "postgres";
import {createHash,randomBytes} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {demoRoles,type DemoRole} from "./demo-roles";
let connection:ReturnType<typeof postgres>|undefined;
export function database(){
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL tanımlanmalı.");
 return connection??=postgres(process.env.DATABASE_URL,{prepare:false,max:2,idle_timeout:20,connect_timeout:10});
}
export type Account={uid:string,email:string,name:string,role:DemoRole,demo_owner:string|null};
export function isRole(role:unknown):role is DemoRole{return typeof role==="string" && Object.hasOwn(demoRoles,role)}
export const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
export const randomToken=()=>randomBytes(32).toString("hex");
export const cookieOptions={httpOnly:true,path:"/",sameSite:"lax" as const,secure:process.env.NODE_ENV==="production"};
export const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export const failure=(message:string,status=400)=>json({error:message},status);
export async function current(req:NextRequest){
 const token=req.cookies.get("odev_session")?.value;
 if(!token)return null;
 const sql=database();
 const [account]=await sql<Account[]>`SELECT uid,email,name,role,demo_owner FROM odev.sessions WHERE token=${digest(token)} AND expires>now()`;
 return account??null;
}
export function sameOrigin(req:NextRequest){
 try{
   const origin=new URL(req.headers.get("origin")||"");
   return origin.host===req.headers.get("host") && (origin.protocol==="https:" || (!process.env.VERCEL && origin.protocol==="http:"));
 }catch{return false}
}
