import React, { useEffect, useRef } from "react";

export interface EditorialComposerProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "title"> {
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  helper?: React.ReactNode;
  loading?: boolean;
  dirty?: boolean;
}

export function EditorialComposer({ eyebrow, title, subtitle, actions, helper, loading=false, dirty=false, className="", value, onInput, ...textareaProps }: EditorialComposerProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useEffect(() => { const el=ref.current; if(!el) return; el.style.height="auto"; el.style.height=`${Math.max(420,el.scrollHeight)}px`; }, [value]);
  return <section className={`hdud-editorial-composer ${className}`.trim()} style={{maxWidth:1000,margin:"0 auto",padding:"30px 0 56px"}}>
    <header style={{display:"flex",justifyContent:"space-between",gap:20,alignItems:"flex-end",marginBottom:20,flexWrap:"wrap"}}>
      <div>{eyebrow&&<span style={{fontSize:11,fontWeight:900,letterSpacing:"2.3px",opacity:.52}}>{eyebrow}</span>}{title&&<h2 style={{font:"500 34px/1.1 Georgia,serif",margin:"7px 0 0"}}>{title}</h2>}{subtitle&&<p style={{margin:"8px 0 0",opacity:.65}}>{subtitle}</p>}</div>{actions&&<div style={{display:"flex",gap:9,flexWrap:"wrap"}}>{actions}</div>}
    </header>
    {dirty&&<div style={{padding:"13px 16px",borderRadius:12,margin:"12px 0 20px",background:"#fff5d8"}}>A composição mudou. Gere novamente o manuscrito para consolidar a unidade editorial.</div>}
    {loading?<div style={{minHeight:420,display:"grid",placeItems:"center",opacity:.6}}>Preparando o manuscrito…</div>:<textarea ref={ref} value={value} onInput={(e)=>{const el=e.currentTarget;el.style.height="auto";el.style.height=`${Math.max(420,el.scrollHeight)}px`;onInput?.(e);}} style={{width:"100%",minHeight:420,boxSizing:"border-box",border:0,outline:0,resize:"none",overflow:"hidden",background:"transparent",font:"20px/1.9 Georgia,serif",color:"inherit",...textareaProps.style}} {...textareaProps}/>}
    {helper&&<div style={{fontSize:13,opacity:.62,marginTop:10}}>{helper}</div>}
  </section>;
}
export default EditorialComposer;
