import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../lib/api";
import MessageBubble, { type MessageItem } from "../components/messages/MessageBubble";
import MessageComposer from "../components/messages/MessageComposer";

type Payload={me_author_id:number;conversation:{conversation_id:number;peer:{author_id:number;name:string;avatar_url?:string|null}};messages:MessageItem[]};
type UsageFeature={code?:string|null;int_value?:number|null};
type UsagePayload={features?:UsageFeature[]};

function initials(name:string){const p=String(name||"").trim().split(/\s+/).filter(Boolean);return `${p[0]?.[0]||"H"}${p[1]?.[0]||p[0]?.[1]||"D"}`.toUpperCase().slice(0,2)}
function PeerAvatar({name,url}:{name:string;url?:string|null}){const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[url]);return <div style={{width:52,height:52,borderRadius:18,overflow:"hidden",display:"grid",placeItems:"center",flexShrink:0,background:"linear-gradient(145deg,var(--hdud-accent-bg),var(--hdud-surface-2))",border:"1px solid color-mix(in srgb,var(--hdud-accent-border) 42%,var(--hdud-border))",boxShadow:"0 10px 26px rgba(0,0,0,.08)",fontWeight:950,fontSize:15}}>{url&&!failed?<img src={url} alt={name} onError={()=>setFailed(true)} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:initials(name)}</div>}

export default function ConversationPage(){
 const {conversationId}=useParams(); const id=Number(conversationId); const nav=useNavigate();
 const [data,setData]=useState<Payload|null>(null); const [error,setError]=useState(""); const [maxUploadBytes,setMaxUploadBytes]=useState<number|null>(null); const bottom=useRef<HTMLDivElement|null>(null);
 const load=useCallback(async()=>{if(!id)return;try{const r=await apiGet<Payload>(`/messages/${id}`);setData(r);setError("");await apiPost(`/messages/${id}/read`,{});}catch(e:any){setError(e?.message||"Não foi possível carregar a conversa.")}},[id]);
 const loadUploadLimit=useCallback(async()=>{try{const r=await apiGet<UsagePayload>("/me/usage");const f=(r?.features||[]).find(x=>String(x?.code||"").toUpperCase()==="UPLOAD_MAX_BYTES");const n=Number(f?.int_value||0);setMaxUploadBytes(Number.isFinite(n)&&n>0?n:null)}catch{setMaxUploadBytes(null)}},[]);
 useEffect(()=>{void load();void loadUploadLimit();const t=setInterval(()=>void load(),5000);return()=>clearInterval(t)},[load,loadUploadLimit]);
 useEffect(()=>{bottom.current?.scrollIntoView({behavior:"smooth"})},[data?.messages?.length]);
 async function send(content:string,file?:File|null){if(file){const form=new FormData();if(content)form.append("content",content);form.append("file",file);await apiPost(`/messages/${id}/messages`,form)}else await apiPost(`/messages/${id}/messages`,{content});await load()}
 const mine=Number(data?.me_author_id||0); const peer=data?.conversation?.peer; const peerName=peer?.name||"Conversa";
 return <main style={{width:"100%",height:"calc(100vh - 46px)",minHeight:620,maxWidth:1380,margin:"0",boxSizing:"border-box",display:"flex",flexDirection:"column"}}>
  <button onClick={()=>nav("/messages")} style={{alignSelf:"flex-start",border:0,background:"transparent",color:"var(--hdud-muted)",cursor:"pointer",padding:"0 2px 10px",fontWeight:850,fontSize:12}}>← Todas as conversas</button>
  <section style={{flex:1,minHeight:0,display:"grid",gridTemplateRows:"auto minmax(0,1fr) auto",overflow:"hidden",border:"1px solid color-mix(in srgb,var(--hdud-border) 88%,transparent)",borderRadius:26,background:"color-mix(in srgb,var(--hdud-surface) 96%,transparent)",boxShadow:"0 24px 70px color-mix(in srgb,var(--hdud-shadow-2) 14%,transparent), inset 0 1px 0 rgba(255,255,255,.32)"}}>
   <header style={{display:"flex",alignItems:"center",gap:14,padding:"14px 18px",borderBottom:"1px solid var(--hdud-border)",background:"linear-gradient(90deg,color-mix(in srgb,var(--hdud-accent-bg) 28%,var(--hdud-surface)),var(--hdud-surface) 48%,color-mix(in srgb,var(--hdud-warn-bg) 12%,var(--hdud-surface)))"}}>
    <PeerAvatar name={peerName} url={peer?.avatar_url}/><div style={{minWidth:0,flex:1}}><div style={{fontSize:10,fontWeight:950,letterSpacing:".13em",textTransform:"uppercase",color:"var(--hdud-muted)"}}>Conexão narrativa</div><h1 style={{margin:"2px 0 1px",fontSize:22,lineHeight:1.08,letterSpacing:"-.025em",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{peerName}</h1><div style={{display:"flex",alignItems:"center",gap:7,fontSize:11,color:"var(--hdud-muted)"}}><span style={{width:7,height:7,borderRadius:99,background:"var(--hdud-accent-border)",boxShadow:"0 0 0 3px color-mix(in srgb,var(--hdud-accent-bg) 70%,transparent)"}}/>Uma história compartilhada continua aqui</div></div>
    <button onClick={()=>nav("/messages")} title="Voltar às conversas" style={{width:38,height:38,borderRadius:13,border:"1px solid var(--hdud-border)",background:"color-mix(in srgb,var(--hdud-surface) 88%,transparent)",color:"var(--hdud-muted)",cursor:"pointer",fontSize:17}}>⌂</button>
   </header>
   <div style={{minHeight:0,overflowY:"auto",padding:"22px clamp(18px,3vw,42px)",background:"radial-gradient(720px 340px at 100% 0%,color-mix(in srgb,var(--hdud-accent-bg) 32%,transparent),transparent 70%),radial-gradient(620px 320px at 0% 100%,color-mix(in srgb,var(--hdud-warn-bg) 16%,transparent),transparent 72%),color-mix(in srgb,var(--hdud-bg) 58%,var(--hdud-surface))"}}>
    {error?<div style={{padding:14,borderRadius:14,background:"color-mix(in srgb,var(--hdud-danger,#b91c1c) 8%,transparent)",color:"var(--hdud-danger,#b91c1c)",fontWeight:800}}>{error}</div>:data?.messages?.length?data.messages.map(m=><MessageBubble key={m.message_id} message={m} mine={m.sender_author_id===mine}/>):<div style={{height:"100%",minHeight:300,display:"grid",placeItems:"center",textAlign:"center",color:"var(--hdud-muted)"}}><div><div style={{fontSize:34,marginBottom:8}}>✦</div><strong style={{display:"block",color:"var(--hdud-text)",fontSize:18}}>Toda conversa começa em algum lugar.</strong><span style={{fontSize:12}}>Escreva a primeira mensagem desta conexão.</span></div></div>}<div ref={bottom}/>
   </div>
   <div style={{padding:"10px 16px 14px",background:"linear-gradient(180deg,color-mix(in srgb,var(--hdud-surface) 94%,transparent),var(--hdud-surface))",borderTop:"1px solid color-mix(in srgb,var(--hdud-border) 70%,transparent)"}}><MessageComposer onSend={send} disabled={!data} maxUploadBytes={maxUploadBytes}/></div>
  </section>
 </main>
}
