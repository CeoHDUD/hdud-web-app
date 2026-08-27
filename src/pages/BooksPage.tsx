// C:\HDUD_DATA\hdud-web-app\src\pages\BooksPage.tsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

type Book = { book_id:number; title:string; subtitle?:string|null; synopsis?:string|null; status?:string|null; updated_at?:string|null; published_at?:string|null; created_at?:string|null; chapter_count?:number|null; memory_count?:number|null };
type Chapter = { chapter_id:number; title:string; description?:string|null; status?:string|null; publication_status?:string|null; updated_at?:string|null; published_at?:string|null; created_at?:string|null };
type SelectedChapter = { chapter_id:number; sort_order:number; part_title?:string|null };
type PreviewMemory = { memory_id:number; author_id?:number|null; title?:string|null; sort_order?:number|null; media_id?:number|null; image_url?:string|null; cover_url?:string|null; media_url?:string|null; image_aspect_ratio?:number|null };
type PreviewImage = { memory_id:number; url:string; side:"left"|"right"; aspectRatio?:number|null };
type PreviewBlock = { text:string; images:PreviewImage[]; continued?:boolean };
type PreviewChapter = { chapter_id:number; title:string; description?:string|null; body:string; memories:PreviewMemory[] };
type PreviewPage =
  | { kind:"cover" }
  | { kind:"chapterCover"; chapter_id:number; chapterNumber:number; chapterTitle:string; description?:string|null }
  | { kind:"content"; chapter_id:number; chapterNumber:number; chapterTitle:string; blocks:PreviewBlock[]; isChapterLastPage?:boolean };
type Filter = "all"|"draft"|"published";
type Mode = "library"|"reader"|"editor"|"preview";

type BookCapabilities = {
  ok?: boolean;
  book_assembly: boolean;
  pdf_generation: boolean;
  book_theme_tier: "NONE" | "BASIC" | "ADVANCED" | "PREMIUM" | string;
};


function token(){ return localStorage.getItem("hdud_access_token")||localStorage.getItem("HDUD_TOKEN")||localStorage.getItem("access_token")||localStorage.getItem("token"); }
function base(){ const raw=String((import.meta as any).env?.VITE_API_BASE_URL||"http://127.0.0.1:4000").trim().replace(/\/+$/,""); return raw.replace("localhost","127.0.0.1"); }
async function request(path:string, init?:RequestInit){ const t=token(); const r=await fetch(`${base()}${path}`,{...init,cache:"no-store",headers:{"Content-Type":"application/json",...(t?{Authorization:`Bearer ${t}`}:{ }),...(init?.headers||{})}}); const j=await r.json().catch(()=>null); if(r.status===401) window.location.assign("/login"); if(!r.ok) throw new Error(j?.error||j?.detail||`Erro HTTP ${r.status}`); return j; }
function arr<T=any>(v:any):T[]{ if(Array.isArray(v))return v; if(Array.isArray(v?.items))return v.items; if(Array.isArray(v?.data))return v.data; return []; }
function published(v?:string|null){ return ["PUBLIC","PUBLISHED","SHARED"].includes(String(v||"").toUpperCase()); }
function fmt(v?:string|null){ if(!v)return "—"; const d=new Date(v); if(Number.isNaN(d.getTime()))return "—"; return new Intl.DateTimeFormat("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(d); }
function excerpt(v?:string|null,max=145){ const s=String(v||"").replace(/\s+/g," ").trim(); return s.length>max?`${s.slice(0,max-1)}…`:s; }
function chapterBody(payload:any){ const root=payload?.data&&typeof payload.data==="object"?payload.data:payload; const chapter=root?.chapter&&typeof root.chapter==="object"?root.chapter:root; const version=root?.current_version||root?.currentVersion||root?.version||{}; return String(root?.body??root?.content??chapter?.body??chapter?.content??version?.body??version?.content??""); }
function chapterTitle(payload:any,fallback:string){ const root=payload?.data&&typeof payload.data==="object"?payload.data:payload; const chapter=root?.chapter&&typeof root.chapter==="object"?root.chapter:root; return String(chapter?.title??root?.title??fallback); }
function chapterDescription(payload:any,fallback?:string|null){ const root=payload?.data&&typeof payload.data==="object"?payload.data:payload; const chapter=root?.chapter&&typeof root.chapter==="object"?root.chapter:root; return chapter?.description??root?.description??fallback??null; }
function clean(value:any){ return String(value??"").replace(/\s+/g," ").trim(); }
function positiveInt(value:any):number|null{ const n=Number(value); return Number.isInteger(n)&&n>0?n:null; }
function normalizeComparable(value:any){ return clean(value).toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim(); }
function chapterParagraphs(value:string, chapterTitle:string){
  const source=String(value||"").replace(/\r\n/g,"\n").replace(/\r/g,"\n").trim();
  if(!source) return [] as string[];
  const list=source.split(/\n\s*\n+/).map(x=>x.trim()).filter(Boolean);
  if(list.length && normalizeComparable(list[0])===normalizeComparable(chapterTitle)) list.shift();
  return list;
}
function previewMemoriesOf(payload:any):PreviewMemory[]{
  const root=payload?.data&&typeof payload.data==="object"?payload.data:payload;
  const list=Array.isArray(root)?root:Array.isArray(root?.items)?root.items:Array.isArray(root?.memories)?root.memories:[];
  return list.map((item:any)=>({
    memory_id:Number(item?.memory_id??item?.id),
    author_id:positiveInt(item?.author_id),
    title:item?.title??null,
    sort_order:Number.isFinite(Number(item?.sort_order))?Number(item.sort_order):null,
    media_id:positiveInt(item?.media_id),
    image_url:item?.image_url??item?.feed_url??null,
    cover_url:item?.cover_url??null,
    media_url:item?.media_url??null,
  })).filter((m:PreviewMemory)=>positiveInt(m.memory_id)).sort((a:PreviewMemory,b:PreviewMemory)=>Number(a.sort_order??999999)-Number(b.sort_order??999999));
}
function memoryImage(memory:PreviewMemory):string|null{
  const authorId=positiveInt(memory.author_id), memoryId=positiveInt(memory.memory_id), mediaId=positiveInt(memory.media_id);
  if(authorId&&memoryId&&mediaId) return `/cdn/memory-media/${authorId}/${memoryId}/${mediaId}/original`;
  return clean(memory.image_url||memory.cover_url||memory.media_url)||null;
}
function absoluteAssetUrl(url:string){
  const value=String(url||"").trim();
  if(!value) return "";
  if(/^https?:\/\//i.test(value)) return value;
  try{ return new URL(value,window.location.origin).toString(); }catch{ return value; }
}
function editorialImagePlacements(paragraphCount:number, memories:PreviewMemory[]){
  const illustrated=memories.map((memory,index)=>({memory,index,url:memoryImage(memory)})).filter(x=>Boolean(x.url));
  if(!illustrated.length) return [] as {paragraphIndex:number; image:PreviewImage}[];
  const count=illustrated.length;
  return illustrated.map(({memory,url},imageIndex)=>{
    const paragraphIndex=imageIndex===0?0:Math.min(Math.max(1,paragraphCount-1),Math.max(1,Math.round((imageIndex/count)*Math.max(1,paragraphCount-1))));
    return { paragraphIndex, image:{memory_id:memory.memory_id,url:String(url),side:imageIndex%2===0?"left":"right" as "left"|"right",aspectRatio:memory.image_aspect_ratio??null} };
  });
}

const ELE={
  pageWidth:620,
  pageHeight:877,
  bodyWidth:552,
  usableHeight:805,
  lineHeight:26,
  font:'400 15.5px Georgia',
  paragraphGap:13,
  imageWidth:198,
  imageMaxHeight:198,
  imageGap:16,
  minimumSplitLines:2,
  minimumPageFillRatio:0.86,
  lastPageFillRatio:0.28,
  keepImageWithTextLines:3,
};

function measureContext(){
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d");
  if(ctx) ctx.font=ELE.font;
  return ctx;
}

function wrapMeasured(text:string,maxWidth:number,ctx:CanvasRenderingContext2D|null){
  const words=String(text||"").trim().split(/\s+/).filter(Boolean);
  if(!words.length) return [] as string[];
  if(!ctx){
    const approx=Math.max(18,Math.floor(maxWidth/8));
    const lines:string[]=[]; let current="";
    for(const word of words){ const next=current?`${current} ${word}`:word; if(current&&next.length>approx){lines.push(current);current=word;}else current=next; }
    if(current) lines.push(current); return lines;
  }
  const lines:string[]=[]; let current="";
  for(const word of words){
    const next=current?`${current} ${word}`:word;
    if(current&&ctx.measureText(next).width>maxWidth){ lines.push(current); current=word; }
    else current=next;
  }
  if(current) lines.push(current);
  return lines;
}

function imageHeight(image?:PreviewImage|null){
  if(!image) return 0;
  const ratio=Number(image.aspectRatio);
  if(Number.isFinite(ratio)&&ratio>0) return Math.min(ELE.imageMaxHeight,Math.max(72,ELE.imageWidth/ratio));
  return ELE.imageMaxHeight;
}

function layoutLines(text:string,image:PreviewImage|undefined,ctx:CanvasRenderingContext2D|null){
  if(!image) return wrapMeasured(text,ELE.bodyWidth,ctx);
  const words=String(text||"").trim().split(/\s+/).filter(Boolean);
  if(!words.length) return [] as string[];
  const narrowWidth=ELE.bodyWidth-ELE.imageWidth-ELE.imageGap;
  const narrowLines=Math.max(1,Math.ceil(imageHeight(image)/ELE.lineHeight));
  const lines:string[]=[]; let current="";
  for(const word of words){
    const width=lines.length<narrowLines?narrowWidth:ELE.bodyWidth;
    const next=current?`${current} ${word}`:word;
    const measured=ctx?ctx.measureText(next).width:next.length*7.5;
    if(current&&measured>width){ lines.push(current); current=word; }
    else current=next;
  }
  if(current) lines.push(current);
  return lines;
}

function blockHeight(lines:number,image?:PreviewImage){
  return Math.max(lines*ELE.lineHeight,imageHeight(image))+ELE.paragraphGap;
}

function splitParagraphForHeight(text:string,image:PreviewImage|undefined,available:number,ctx:CanvasRenderingContext2D|null){
  const lines=layoutLines(text,image,ctx);
  if(!lines.length) return {take:"",rest:"",height:0,complete:true};
  const fullHeight=blockHeight(lines.length,image);
  if(fullHeight<=available) return {take:lines.join(" "),rest:"",height:fullHeight,complete:true};

  const maxByText=Math.floor((available-ELE.paragraphGap)/ELE.lineHeight);
  let takeCount=Math.min(lines.length,maxByText);
  if(image){
    while(takeCount>0&&blockHeight(takeCount,image)>available) takeCount-=1;
  }
  if(takeCount<=0) return {take:"",rest:text,height:0,complete:false};

  // Widow/orphan básico: quando houver espaço editorial, mantemos duas linhas em cada lado.
  if(lines.length>ELE.minimumSplitLines*2){
    if(takeCount<ELE.minimumSplitLines) return {take:"",rest:text,height:0,complete:false};
    if(lines.length-takeCount<ELE.minimumSplitLines) takeCount=Math.max(ELE.minimumSplitLines,lines.length-ELE.minimumSplitLines);
  }

  const take=lines.slice(0,takeCount).join(" ");
  const rest=lines.slice(takeCount).join(" ");
  return {take,rest,height:blockHeight(takeCount,image),complete:!rest};
}

async function attachImageMetrics(chapters:PreviewChapter[]){
  const cache=new Map<string,number|null>();
  async function ratioOf(url:string){
    if(cache.has(url)) return cache.get(url)??null;
    const ratio=await new Promise<number|null>((resolve)=>{
      const image=new Image();
      image.onload=()=>resolve(image.naturalWidth>0&&image.naturalHeight>0?image.naturalWidth/image.naturalHeight:null);
      image.onerror=()=>resolve(null);
      image.src=absoluteAssetUrl(url);
    });
    cache.set(url,ratio); return ratio;
  }
  return await Promise.all(chapters.map(async chapter=>({
    ...chapter,
    memories:await Promise.all(chapter.memories.map(async memory=>{
      const url=memoryImage(memory);
      return {...memory,image_aspect_ratio:url?await ratioOf(url):null};
    })),
  })));
}

function buildPreviewPages(chapters:PreviewChapter[]):PreviewPage[]{
  const pages:PreviewPage[]=[{kind:"cover"}];
  const ctx=measureContext();

  chapters.forEach((chapter,chapterIndex)=>{
    pages.push({
      kind:"chapterCover",
      chapter_id:chapter.chapter_id,
      chapterNumber:chapterIndex+1,
      chapterTitle:chapter.title,
      description:chapter.description,
    });

    const chapterContentStart=pages.length;
    const source=chapterParagraphs(chapter.body,chapter.title);
    const placements=editorialImagePlacements(source.length,chapter.memories);
    const byParagraph=new Map<number,PreviewImage[]>();
    placements.forEach(({paragraphIndex,image})=>{
      const list=byParagraph.get(paragraphIndex)||[];
      list.push(image);
      byParagraph.set(paragraphIndex,list);
    });

    if(!source.length){
      pages.push({
        kind:"content",
        chapter_id:chapter.chapter_id,
        chapterNumber:chapterIndex+1,
        chapterTitle:chapter.title,
        blocks:[],
        isChapterLastPage:true,
      });
      return;
    }

    let currentBlocks:PreviewBlock[]=[];
    let usedHeight=0;

    const flush=(isChapterLastPage=false)=>{
      if(!currentBlocks.length) return;
      pages.push({
        kind:"content",
        chapter_id:chapter.chapter_id,
        chapterNumber:chapterIndex+1,
        chapterTitle:chapter.title,
        blocks:currentBlocks,
        isChapterLastPage,
      });
      currentBlocks=[];
      usedHeight=0;
    };

    source.forEach((paragraph,paragraphIndex)=>{
      let remaining=paragraph;
      let firstFragment=true;
      const images=byParagraph.get(paragraphIndex)||[];
      let primaryImage=images[0];

      while(remaining){
        let available=ELE.usableHeight-usedHeight;

        // Keep With Image: não deixa uma imagem entrar espremida com texto insuficiente.
        if(firstFragment&&primaryImage&&currentBlocks.length){
          const minImageBundle=Math.max(
            imageHeight(primaryImage)+ELE.paragraphGap,
            ELE.keepImageWithTextLines*ELE.lineHeight+ELE.paragraphGap
          );
          if(available<minImageBundle){
            flush(false);
            available=ELE.usableHeight;
          }
        }

        let split=splitParagraphForHeight(
          remaining,
          firstFragment?primaryImage:undefined,
          available,
          ctx
        );

        if(!split.take){
          flush(false);
          available=ELE.usableHeight;
          split=splitParagraphForHeight(
            remaining,
            firstFragment?primaryImage:undefined,
            available,
            ctx
          );
        }

        if(!split.take){
          const emergency=layoutLines(remaining,firstFragment?primaryImage:undefined,ctx);
          const takeCount=Math.max(
            1,
            Math.min(
              emergency.length,
              Math.floor((ELE.usableHeight-ELE.paragraphGap)/ELE.lineHeight)
            )
          );
          split={
            take:emergency.slice(0,takeCount).join(" "),
            rest:emergency.slice(takeCount).join(" "),
            height:blockHeight(takeCount,firstFragment?primaryImage:undefined),
            complete:takeCount>=emergency.length,
          };
        }

        currentBlocks.push({
          text:split.take,
          images:firstFragment&&primaryImage?[primaryImage]:[],
          continued:!firstFragment,
        });
        usedHeight+=split.height;
        remaining=split.rest;
        firstFragment=false;
        primaryImage=undefined;

        if(remaining) flush(false);
      }

      for(const extraImage of images.slice(1)){
        const h=imageHeight(extraImage)+ELE.paragraphGap;
        if(currentBlocks.length&&usedHeight+h>ELE.usableHeight) flush(false);
        currentBlocks.push({text:"",images:[extraImage],continued:true});
        usedHeight+=h;
      }
    });

    // Última página do capítulo: aceita o silêncio editorial do encerramento.
    flush(true);

    // Segurança semântica: garante que apenas a última página do capítulo fique marcada.
    for(let i=chapterContentStart;i<pages.length;i++){
      const page=pages[i];
      if(page.kind==="content"&&page.chapter_id===chapter.chapter_id){
        page.isChapterLastPage=i===pages.length-1;
      }
    }
  });

  return pages;
}
function contentFolio(pages:PreviewPage[],index:number){
  if(index<0||pages[index]?.kind!=="content") return null;
  let folio=0;
  for(let i=0;i<=index;i++) if(pages[i]?.kind==="content") folio+=1;
  return folio;
}

function esc(value:any){ return String(value??"").replace(/[&<>\"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'\"':"&quot;","'":"&#039;"}[ch]||ch)); }

export default function BooksPage(){
  const nav=useNavigate();
  const [mode,setMode]=useState<Mode>("library");
  const [filter,setFilter]=useState<Filter>("all");
  const [search,setSearch]=useState("");
  const [books,setBooks]=useState<Book[]>([]);
  const [chapters,setChapters]=useState<Chapter[]>([]);
  const [selectedId,setSelectedId]=useState<number|null>(null);
  const [selected,setSelected]=useState<SelectedChapter[]>([]);
  const [title,setTitle]=useState("");
  const [subtitle,setSubtitle]=useState("");
  const [synopsis,setSynopsis]=useState("");
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState<string|null>(null);
  const [previewChapters,setPreviewChapters]=useState<PreviewChapter[]>([]);
  const [previewPages,setPreviewPages]=useState<PreviewPage[]>([{kind:"cover"}]);
  const [previewIndex,setPreviewIndex]=useState(0);
  const [previewLoading,setPreviewLoading]=useState(false);
  const [readerScale,setReaderScale]=useState(1);
  const [capabilities,setCapabilities]=useState<BookCapabilities|null>(null);

  const current=useMemo(()=>books.find(b=>b.book_id===selectedId)||null,[books,selectedId]);
  const chapterMap=useMemo(()=>new Map(chapters.map(c=>[c.chapter_id,c])),[chapters]);
  const filtered=useMemo(()=>books.filter(b=>filter==="all"||(filter==="published"?published(b.status):!published(b.status))).filter(b=>`${b.title} ${b.subtitle||""}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"))),[books,filter,search]);
  const ordered=useMemo(()=>[...selected].sort((a,b)=>a.sort_order-b.sort_order),[selected]);
  const available=useMemo(()=>chapters.filter(c=>!selected.some(s=>s.chapter_id===c.chapter_id)),[chapters,selected]);
  const previewTotal=previewPages.length;
  const previewPage=previewPages[previewIndex]||previewPages[0]||{kind:"cover" as const};
  const previewFolio=contentFolio(previewPages,previewIndex);

  async function load(){
    setLoading(true);
    try{
      const caps=await request("/api/books/capabilities");
      const normalizedCaps:BookCapabilities={
        ok:!!caps?.ok,
        book_assembly:!!caps?.book_assembly,
        pdf_generation:!!caps?.pdf_generation,
        book_theme_tier:String(caps?.book_theme_tier||"NONE").toUpperCase(),
      };
      setCapabilities(normalizedCaps);

      if(!normalizedCaps.book_assembly){
        setBooks([]);
        setChapters([]);
        return;
      }

      const [bp,cp]=await Promise.all([request("/api/books"),request("/api/chapters")]);
      setBooks(arr<Book>(bp).map(b=>({...b,book_id:Number(b.book_id),chapter_count:Number(b.chapter_count||0),memory_count:Number(b.memory_count||0)})));
      setChapters(arr<Chapter>(cp).map(c=>({...c,chapter_id:Number(c.chapter_id)})));
    }catch(e:any){
      setMessage(e?.message||"Não foi possível carregar seus livros.");
    }finally{
      setLoading(false);
    }
  }
  useEffect(()=>{void load();},[]);

  useEffect(()=>{
    if(mode!=="preview") return;

    const previousHtmlOverflow=document.documentElement.style.overflow;
    const previousBodyOverflow=document.body.style.overflow;

    function updateReaderScale(){
      const horizontalChrome=210;
      const verticalChrome=92;
      const scaleByWidth=(window.innerWidth-horizontalChrome)/ELE.pageWidth;
      const scaleByHeight=(window.innerHeight-verticalChrome)/ELE.pageHeight;
      setReaderScale(Math.max(.62,Math.min(1.12,scaleByWidth,scaleByHeight)));
    }

    function onKeyDown(event:KeyboardEvent){
      if(event.key==="ArrowLeft"||event.key==="PageUp"){
        event.preventDefault();
        setPreviewIndex(v=>Math.max(0,v-1));
      }
      if(event.key==="ArrowRight"||event.key==="PageDown"){
        event.preventDefault();
        setPreviewIndex(v=>Math.min(previewTotal-1,v+1));
      }
      if(event.key==="Escape"){
        event.preventDefault();
        setMode("reader");
      }
    }

    document.documentElement.style.overflow="hidden";
    document.body.style.overflow="hidden";
    updateReaderScale();

    window.addEventListener("resize",updateReaderScale);
    window.addEventListener("keydown",onKeyDown);
    return ()=>{
      document.documentElement.style.overflow=previousHtmlOverflow;
      document.body.style.overflow=previousBodyOverflow;
      window.removeEventListener("resize",updateReaderScale);
      window.removeEventListener("keydown",onKeyDown);
    };
  },[mode,previewTotal]);

  async function hydrate(book:Book,nextMode:Mode){ setBusy(true); setSelectedId(book.book_id); try{ const p=await request(`/api/books/${book.book_id}/preview`); setTitle(String(p?.title??book.title??"")); setSubtitle(String(p?.subtitle??book.subtitle??"")); setSynopsis(String(p?.synopsis??book.synopsis??"")); const list=arr<any>(p?.chapters).length?arr<any>(p.chapters):arr<any>(p?.parts).flatMap(x=>arr<any>(x?.chapters)); setSelected(list.map((x:any,i:number)=>({chapter_id:Number(x.chapter_id),sort_order:Number(x.sort_order||i+1),part_title:x.part_title||null})).filter((x:any)=>x.chapter_id>0)); setPreviewChapters([]); setPreviewPages([{kind:"cover"}]); setPreviewIndex(0); setMode(nextMode); window.scrollTo({top:0,behavior:"smooth"}); }catch(e:any){setMessage(e?.message||"Não foi possível abrir o livro.");}finally{setBusy(false);} }
  function newBook(){
    if(!capabilities?.book_assembly){
      setMessage("A montagem de livros está disponível a partir do plano Pro.");
      return;
    }
    setSelectedId(null); setTitle(""); setSubtitle(""); setSynopsis(""); setSelected([]); setPreviewChapters([]); setPreviewPages([{kind:"cover"}]); setPreviewIndex(0); setMode("editor"); window.scrollTo({top:0,behavior:"smooth"});
  }
  function move(index:number,dir:-1|1){ const t=index+dir; if(t<0||t>=ordered.length)return; const n=[...ordered]; [n[index],n[t]]=[n[t],n[index]]; setSelected(n.map((x,i)=>({...x,sort_order:i+1}))); }
  function remove(id:number){ setSelected(prev=>prev.filter(x=>x.chapter_id!==id).map((x,i)=>({...x,sort_order:i+1}))); }
  function add(c:Chapter){ setSelected(prev=>[...prev,{chapter_id:c.chapter_id,sort_order:prev.length+1,part_title:null}]); }
  async function save(status:"DRAFT"|"PUBLIC"){ if(!title.trim()){setMessage("Informe o título do livro.");return;} setBusy(true); try{ const payload={title:title.trim(),subtitle:subtitle.trim()||null,synopsis:synopsis.trim()||null,description:null,status,chapters:ordered.map((x,i)=>({...x,sort_order:i+1,part_title:x.part_title||null}))}; const method=selectedId?"PUT":"POST"; const path=selectedId?`/api/books/${selectedId}`:"/api/books"; const r=await request(path,{method,body:JSON.stringify(payload)}); const id=Number(r?.book_id||selectedId); if(status==="PUBLIC"&&id) await request(`/api/books/${id}/publish`,{method:"POST",body:"{}"}); await load(); setSelectedId(id||null); setMessage(status==="PUBLIC"?"Livro publicado.":"Livro salvo."); setMode("library"); }catch(e:any){setMessage(e?.message||"Não foi possível salvar o livro.");}finally{setBusy(false);} }
  async function unpublishBook(){
    if(!selectedId) return;
    setBusy(true);
    try{
      await request(`/api/books/${selectedId}/unpublish`,{method:"POST",body:"{}"});
      await load();
      setMessage("Livro despublicado.");
      setMode("library");
    }catch(e:any){
      setMessage(e?.message||"Não foi possível despublicar o livro.");
    }finally{
      setBusy(false);
    }
  }

  async function openPreview(){
    if(!selectedId){ setMessage("Salve o livro antes de abrir o preview."); return; }
    if(!ordered.length){ setMessage("Adicione ao menos um capítulo para folhear o livro."); return; }
    setPreviewLoading(true);
    try{
      const result=await Promise.all(ordered.map(async item=>{
        const baseChapter=chapterMap.get(item.chapter_id);
        const [payload,memoriesPayload]=await Promise.all([
          request(`/api/chapters/${item.chapter_id}`),
          request(`/api/chapters/${item.chapter_id}/memories`).catch(()=>({items:[]})),
        ]);
        return {
          chapter_id:item.chapter_id,
          title:chapterTitle(payload,baseChapter?.title||`Capítulo ${item.chapter_id}`),
          description:chapterDescription(payload,baseChapter?.description),
          body:chapterBody(payload),
          memories:previewMemoriesOf(memoriesPayload),
        } as PreviewChapter;
      }));
      const measured=await attachImageMetrics(result);
      setPreviewChapters(measured);
      setPreviewPages(buildPreviewPages(measured));
      setPreviewIndex(0);
      setMode("preview");
    }catch(e:any){ setMessage(e?.message||"Não foi possível preparar o preview do livro."); }
    finally{ setPreviewLoading(false); }
  }

  async function generatePdf(){
    if(!capabilities?.pdf_generation){
      setMessage("A geração de PDF do livro está disponível nos planos Plus e Premium.");
      return;
    }
    if(previewPages.length<=1){ setMessage("Abra o preview primeiro para preparar o PDF."); return; }

    const bookTitle=title||current?.title||"Livro";
    setBusy(true);
    setMessage("Gerando PDF…");

    try{
      const PAGE_W=1240;
      const PAGE_H=1754; // A4 retrato em proporção de alta resolução.
      const PT_W=595.28;
      const PT_H=841.89;

      function wrapCanvasText(ctx:CanvasRenderingContext2D,text:string,maxWidth:number){
        const words=String(text||"").split(/\s+/).filter(Boolean);
        const lines:string[]=[]; let line="";
        for(const word of words){
          const candidate=line?`${line} ${word}`:word;
          if(line&&ctx.measureText(candidate).width>maxWidth){ lines.push(line); line=word; }
          else line=candidate;
        }
        if(line) lines.push(line);
        return lines;
      }

      async function loadImage(src:string){
        return await new Promise<HTMLImageElement|null>((resolve)=>{
          const image=new Image();
          image.onload=()=>resolve(image);
          image.onerror=()=>resolve(null);
          image.src=absoluteAssetUrl(src);
        });
      }

      function drawWrapped(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,maxWidth:number,lineHeight:number){
        const lines=wrapCanvasText(ctx,text,maxWidth);
        for(const line of lines){ ctx.fillText(line,x,y); y+=lineHeight; }
        return y;
      }

      async function renderPage(page:PreviewPage,pageIndex:number){
        const canvas=document.createElement("canvas");
        canvas.width=PAGE_W; canvas.height=PAGE_H;
        const ctx=canvas.getContext("2d");
        if(!ctx) throw new Error("Não foi possível preparar a página do PDF.");

        ctx.fillStyle="#fffdf8"; ctx.fillRect(0,0,PAGE_W,PAGE_H);
        ctx.fillStyle="#172133";

        if(page.kind==="cover"){
          ctx.textAlign="center";
          ctx.fillStyle="#a16c18"; ctx.font="900 22px Arial"; ctx.fillText("H D U D",PAGE_W/2,470);
          ctx.fillStyle="#172133"; ctx.font="700 92px Georgia";
          let y=drawWrapped(ctx,bookTitle,PAGE_W/2,610,900,105);
          if(subtitle){ ctx.fillStyle="#64666d"; ctx.font="400 38px Georgia"; y=drawWrapped(ctx,subtitle,PAGE_W/2,y+35,900,52); }
          ctx.fillStyle="#b58331"; ctx.font="26px Georgia"; ctx.fillText("◆",PAGE_W/2,y+80);
          if(synopsis){ ctx.fillStyle="#555961"; ctx.font="400 27px Georgia"; drawWrapped(ctx,synopsis,PAGE_W/2,y+155,820,42); }
          ctx.fillStyle="#172133"; ctx.font="800 18px Arial"; ctx.fillText("HDUD",PAGE_W/2,PAGE_H-85);
        }else if(page.kind==="chapterCover"){
          ctx.textAlign="center";
          ctx.fillStyle="#a16c18"; ctx.font="900 23px Arial";
          ctx.fillText(`CAPÍTULO ${String(page.chapterNumber).padStart(2,"0")}`,PAGE_W/2,520);
          ctx.fillStyle="#172133"; ctx.font="700 76px Georgia";
          let y=drawWrapped(ctx,page.chapterTitle,PAGE_W/2,650,900,88);
          if(page.description){
            ctx.fillStyle="#6d6f75"; ctx.font="400 34px Georgia";
            y=drawWrapped(ctx,page.description,PAGE_W/2,y+42,840,48);
          }
          ctx.strokeStyle="#c9a35a"; ctx.lineWidth=2;
          ctx.beginPath(); ctx.moveTo(PAGE_W/2-70,y+65); ctx.lineTo(PAGE_W/2+70,y+65); ctx.stroke();
        }else{
          const left=68, right=PAGE_W-68, bodyWidth=right-left;
          const lineHeight=52, paragraphGap=26, imageW=396, imageGap=32, imageMaxH=396;
          let y=82;
          ctx.textAlign="left";

          for(const block of page.blocks){
            const image=block.images[0];
            ctx.fillStyle="#252b35"; ctx.font="400 31px Georgia"; ctx.textAlign="left";

            if(image){
              const img=await loadImage(image.url);
              const ratio=Number(image.aspectRatio);
              const computedH=Number.isFinite(ratio)&&ratio>0?Math.min(imageMaxH,Math.max(144,imageW/ratio)):imageMaxH;
              const imageH=img?Math.min(imageMaxH,Math.round(imageW*(img.naturalHeight/Math.max(1,img.naturalWidth)))):Math.round(computedH);
              const imageX=image.side==="right"?right-imageW:left;
              if(img&&imageH){ ctx.drawImage(img,imageX,y,imageW,imageH); }

              if(block.text){
                const words=String(block.text).trim().split(/\s+/).filter(Boolean);
                const narrowWidth=bodyWidth-imageW-imageGap;
                const narrowLines=Math.max(1,Math.ceil(imageH/lineHeight));
                let current="", lineIndex=0, lineY=y+31;
                const flushLine=(line:string)=>{
                  const width=lineIndex<narrowLines?narrowWidth:bodyWidth;
                  const textX=lineIndex<narrowLines?(image.side==="right"?left:left+imageW+imageGap):left;
                  ctx.fillText(line,textX,lineY); lineY+=lineHeight; lineIndex+=1; return width;
                };
                for(const word of words){
                  const width=lineIndex<narrowLines?narrowWidth:bodyWidth;
                  const candidate=current?`${current} ${word}`:word;
                  if(current&&ctx.measureText(candidate).width>width){ flushLine(current); current=word; } else current=candidate;
                }
                if(current) flushLine(current);
                y=Math.max(y+imageH,y+lineIndex*lineHeight)+paragraphGap;
              }else y+=imageH+paragraphGap;
            }else if(block.text){
              const lines=wrapCanvasText(ctx,block.text,bodyWidth);
              for(const line of lines){ ctx.fillText(line,left,y+31); y+=lineHeight; }
              y+=paragraphGap;
            }
          }

          const folio=contentFolio(previewPages,pageIndex);
          ctx.fillStyle="#8d8d8d"; if(folio!=null){ctx.textAlign="center";ctx.font="700 18px Georgia";ctx.fillText(String(folio),PAGE_W/2,PAGE_H-42);ctx.font="16px Georgia";ctx.fillText(page.chapterTitle,PAGE_W/2,PAGE_H-18);}
        }

        return canvas.toDataURL("image/jpeg",0.92).split(",")[1];
      }

      function base64Bytes(base64:string){
        const binary=atob(base64); const out=new Uint8Array(binary.length);
        for(let i=0;i<binary.length;i++) out[i]=binary.charCodeAt(i);
        return out;
      }
      function ascii(value:string){ return new TextEncoder().encode(value); }
      function concat(parts:Uint8Array[]){ const size=parts.reduce((n,p)=>n+p.length,0); const out=new Uint8Array(size); let offset=0; for(const part of parts){out.set(part,offset);offset+=part.length;} return out; }

      const jpgs:string[]=[];
      for(let i=0;i<previewPages.length;i++) jpgs.push(await renderPage(previewPages[i],i));

      const objects:Uint8Array[]=[];
      const pageObjectIds:number[]=[];
      const imageObjectIds:number[]=[];
      const contentObjectIds:number[]=[];
      let nextId=3;
      for(let i=0;i<jpgs.length;i++){
        pageObjectIds.push(nextId++); imageObjectIds.push(nextId++); contentObjectIds.push(nextId++);
      }
      const kids=pageObjectIds.map(id=>`${id} 0 R`).join(" ");
      objects[1]=ascii(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
      objects[2]=ascii(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pageObjectIds.length} >>\nendobj\n`);

      for(let i=0;i<jpgs.length;i++){
        const pageId=pageObjectIds[i], imageId=imageObjectIds[i], contentId=contentObjectIds[i];
        const imageBytes=base64Bytes(jpgs[i]);
        const imageHead=ascii(`${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${PAGE_W} /Height ${PAGE_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`);
        const imageTail=ascii(`\nendstream\nendobj\n`);
        objects[imageId]=concat([imageHead,imageBytes,imageTail]);
        const stream=`q\n${PT_W} 0 0 ${PT_H} 0 0 cm\n/Im${i+1} Do\nQ\n`;
        objects[contentId]=ascii(`${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`);
        objects[pageId]=ascii(`${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT_W} ${PT_H}] /Resources << /XObject << /Im${i+1} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`);
      }

      const header=ascii("%PDF-1.4\n%âãÏÓ\n");
      const orderedObjects:Uint8Array[]=[];
      for(let id=1;id<nextId;id++) orderedObjects.push(objects[id]);
      const offsets:number[]=[0]; let cursor=header.length;
      for(const obj of orderedObjects){ offsets.push(cursor); cursor+=obj.length; }
      let xref=`xref\n0 ${nextId}\n0000000000 65535 f \n`;
      for(let id=1;id<nextId;id++) xref+=`${String(offsets[id]).padStart(10,"0")} 00000 n \n`;
      const xrefBytes=ascii(xref);
      const trailer=ascii(`trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${cursor}\n%%EOF`);
      const pdf=concat([header,...orderedObjects,xrefBytes,trailer]);
      const blob=new Blob([pdf],{type:"application/pdf"});
      const url=URL.createObjectURL(blob);
      const anchor=document.createElement("a");
      anchor.href=url;
      anchor.download=`${clean(bookTitle).replace(/[^a-z0-9áàâãéêíóôõúç _-]+/gi,"").replace(/\s+/g,"_")||"HDUD"}.pdf`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),1500);
      setMessage("PDF gerado. O download foi iniciado.");
    }catch(e:any){
      setMessage(e?.message||"Não foi possível gerar o PDF.");
    }finally{
      setBusy(false);
    }
  }

  if(loading) return <main className="bae"><style>{css}</style><div className="wrap"><div className="empty">Preparando seus livros...</div></div></main>;

  if(capabilities && !capabilities.book_assembly){
    return <main className="bae"><style>{css}</style><div className="wrap">
      <section className="book-plan-lock">
        <span className="book-plan-lock-kicker">LIVRO · BOOK ASSEMBLY</span>
        <h1>Seu legado continua aqui. A montagem do livro começa no Pro.</h1>
        <p>Memórias, Histórias e Capítulos continuam preservados normalmente. Para montar capítulos em um livro, abrir o leitor editorial e trabalhar a obra como publicação, é necessário o plano Pro ou superior.</p>
        <div className="book-plan-lock-grid">
          <div><strong>PRO</strong><span>Book Assembly</span><small>Temas Básicos</small></div>
          <div><strong>PLUS</strong><span>Book Assembly + PDF</span><small>Temas Avançados</small></div>
          <div><strong>PREMIUM</strong><span>Book Assembly + PDF</span><small>Temas Premium</small></div>
        </div>
        <button className="gold" onClick={()=>nav("/plans")}>Ver planos</button>
      </section>
    </div></main>;
  }

  return <main className="bae"><style>{css}</style><div className="wrap">
    {message?<div className="notice" onClick={()=>setMessage(null)}>{message}</div>:null}

    {mode==="library"?<>
      <header className="library-head"><div><h1>Meus Livros</h1><p>Organize seus capítulos e monte suas obras.</p><div className="book-capability-line"><span>Book Assembly ativo</span><span>{capabilities?.pdf_generation?"PDF liberado":"PDF a partir do Plus"}</span><span>Temas: {String(capabilities?.book_theme_tier||"NONE")==="BASIC"?"Básicos":String(capabilities?.book_theme_tier||"NONE")==="ADVANCED"?"Avançados":String(capabilities?.book_theme_tier||"NONE")==="PREMIUM"?"Premium":"Não disponíveis"}</span></div></div><button className="gold" onClick={newBook}>＋ Novo livro</button></header>
      <section className="filters"><div className="tabs"><button className={filter==="all"?"active":""} onClick={()=>setFilter("all")}>Todos</button><button className={filter==="draft"?"active":""} onClick={()=>setFilter("draft")}>Rascunhos</button><button className={filter==="published"?"active":""} onClick={()=>setFilter("published")}>Publicados</button></div><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="⌕  Buscar livros"/></section>
      <section className="book-list">{filtered.length?filtered.map((b,i)=><article className="book-row" key={b.book_id}>
        <div className={`cover c${i%3}`}><span>HDUD</span><strong>{b.title}</strong></div>
        <div className="book-copy"><h2>{b.title}</h2><p>{b.subtitle||b.synopsis||"Uma obra em construção."}</p><small>▣ Atualizado em {fmt(b.updated_at||b.published_at||b.created_at)}</small><em className={published(b.status)?"published":"draft"}>{published(b.status)?"Publicado":"Rascunho"}</em></div>
        <div className="counts"><div><b>▤</b><strong>{Number(b.chapter_count||0)}</strong><span>Capítulos</span></div><div><b>□</b><strong>{Number(b.memory_count||0)}</strong><span>Memórias</span></div></div>
        <div className="row-actions"><button onClick={()=>void hydrate(b,"reader")} disabled={busy}>▣ Abrir livro</button><button onClick={()=>void hydrate(b,"editor")} disabled={busy}>✎ Editar</button></div>
      </article>):<div className="empty"><h2>Nenhum livro por aqui.</h2><p>Crie seu primeiro livro e comece organizando os capítulos que já fazem parte da sua história.</p><button className="gold" onClick={newBook}>Novo livro</button></div>}</section>
      <footer className="hint">ⓘ Você pode incluir, remover e reordenar capítulos dentro de cada livro.</footer>
    </>:null}

    {mode==="reader"?<>
      <header className="detail-head"><button className="back" onClick={()=>setMode("library")}>← Meus livros</button><div><button className="preview-action" onClick={()=>void openPreview()} disabled={previewLoading||busy}>{previewLoading?"Preparando…":"◫ Preview"}</button><button onClick={()=>current&&hydrate(current,"editor")}>✎ Editar livro</button></div></header>
      <section className="reader"><span>LIVRO</span><h1>{title||current?.title}</h1>{subtitle?<h3>{subtitle}</h3>:null}{synopsis?<p>{synopsis}</p>:null}<div className="reader-rule"/>
        <div className="chapter-reading">{ordered.length?ordered.map((s,i)=>{const c=chapterMap.get(s.chapter_id);return <button key={s.chapter_id} onClick={()=>nav(`/chapters/${s.chapter_id}?bookId=${selectedId}`)}><span>{String(i+1).padStart(2,"0")}</span><div><strong>{c?.title||`Capítulo ${s.chapter_id}`}</strong><small>{excerpt(c?.description)||"Abrir capítulo"}</small></div><b>→</b></button>}):<div className="empty"><h2>Este livro ainda não possui capítulos.</h2><p>Use “Editar livro” para começar a composição.</p></div>}</div>
      </section>
    </>:null}

    {mode==="preview"?
      <div className="book-reader-overlay" role="dialog" aria-modal="true" aria-label="Leitor do livro">
        <div className="book-reader-ambient"/>
        <header className="book-reader-toolbar">
          <button className="reader-close" onClick={()=>setMode("reader")} aria-label="Fechar leitor">← Fechar</button>
          <div className="reader-counter">{previewIndex+1} / {previewTotal}</div>
          <button className="reader-pdf" onClick={generatePdf} disabled={busy||!capabilities?.pdf_generation} title={!capabilities?.pdf_generation?"Disponível a partir do plano Plus":undefined}>{busy?"Gerando…":capabilities?.pdf_generation?"Gerar PDF":"PDF · Plus"}</button>
        </header>

        <main className="book-reader-stage">
          <button
            className="reader-nav reader-nav-prev"
            aria-label="Página anterior"
            onClick={()=>setPreviewIndex(v=>Math.max(0,v-1))}
            disabled={previewIndex===0}
          >‹</button>

          <div className="reader-sheet-slot" style={{width:`${ELE.pageWidth*readerScale}px`,height:`${ELE.pageHeight*readerScale}px`}}>
            <div
              className={`book-sheet reader-book-sheet ${previewPage.kind==="cover"?"opening-sheet":previewPage.kind==="chapterCover"?"chapter-cover-sheet":"chapter-sheet"}`}
              style={{transform:`scale(${readerScale})`}}
              key={`sheet-${previewIndex}`}
            >
              {previewPage.kind==="cover"?
                <div className="opening-page"><span>HDUD</span><h1>{title||current?.title||"Livro"}</h1>{subtitle?<h2>{subtitle}</h2>:null}<div className="opening-mark">◆</div>{synopsis?<p>{synopsis}</p>:null}<small>HDUD</small></div>
              :previewPage.kind==="chapterCover"?
                <div className="chapter-cover-page"><span>CAPÍTULO {String(previewPage.chapterNumber).padStart(2,"0")}</span><h1>{previewPage.chapterTitle}</h1>{previewPage.description?<h2>{previewPage.description}</h2>:null}<div className="chapter-cover-mark"/></div>
              :
                <div className={`manuscript-page${previewPage.isChapterLastPage?" chapter-last-page":""}`}><div className="manuscript-body">{previewPage.blocks.length?previewPage.blocks.map((block,i)=><div className={`preview-block${block.continued?" preview-block-continuation":""}`} key={i}>{block.images.map((image,j)=><figure key={`${image.memory_id}-${j}`} className={`manuscript-image manuscript-image-${image.side}`}><img src={image.url} alt="Imagem do capítulo"/></figure>)}{block.text?<p>{block.text}</p>:null}</div>):<p className="manuscript-empty">Este capítulo ainda não possui manuscrito para leitura.</p>}<div className="preview-clear"/></div><div className="content-footer">{previewFolio!=null?<><b>{previewFolio}</b><span>{previewPage.chapterTitle}</span></>:null}</div></div>}
            </div>
          </div>

          <button
            className="reader-nav reader-nav-next"
            aria-label="Próxima página"
            onClick={()=>setPreviewIndex(v=>Math.min(previewTotal-1,v+1))}
            disabled={previewIndex===previewTotal-1}
          >›</button>
        </main>

        <div className="reader-hint">← → para folhear · Esc para fechar</div>
      </div>
    :null}

    {mode==="editor"?<>
      <header className="detail-head"><button className="back" onClick={()=>setMode("library")}>← Meus livros</button><div>{selectedId?<button className="preview-action" onClick={()=>void openPreview()} disabled={previewLoading||busy}>{previewLoading?"Preparando…":"◫ Preview"}</button>:null}<button onClick={()=>void save("DRAFT")} disabled={busy}>{busy?"Salvando…":"Salvar"}</button>{selectedId&&published(current?.status)?<button className="unpublish-action" onClick={()=>void unpublishBook()} disabled={busy}>Despublicar livro</button>:<button className="gold" onClick={()=>void save("PUBLIC")} disabled={busy}>Publicar livro</button>}</div></header>
      <section className="editor-grid"><div className="editor-main"><span className="eyebrow">EDIÇÃO DO LIVRO</span><h1>{selectedId?"Editar livro":"Novo livro"}</h1><label>Título<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Título do livro"/></label><label>Subtítulo<input value={subtitle} onChange={e=>setSubtitle(e.target.value)} placeholder="Uma frase que apresenta a obra"/></label><label>Sinopse<textarea value={synopsis} onChange={e=>setSynopsis(e.target.value)} placeholder="Uma breve apresentação do livro"/></label>
        <div className="section-title"><div><span>CAPÍTULOS DO LIVRO</span><h2>Ordem narrativa</h2></div><small>Organize com simplicidade: suba, desça ou remova.</small></div>
        <div className="selected-list">{ordered.length?ordered.map((s,i)=>{const c=chapterMap.get(s.chapter_id);return <article key={s.chapter_id}><div className="order">{String(i+1).padStart(2,"0")}</div><div className="chapter-copy"><strong>{c?.title||`Capítulo ${s.chapter_id}`}</strong><span>{excerpt(c?.description)||"Sem descrição curta."}</span></div><div className="chapter-actions"><button onClick={()=>move(i,-1)} disabled={i===0}>↑</button><button onClick={()=>move(i,1)} disabled={i===ordered.length-1}>↓</button><button onClick={()=>nav(`/chapters/${s.chapter_id}?bookId=${selectedId||""}`)}>Abrir</button><button className="remove" onClick={()=>remove(s.chapter_id)}>Remover</button></div></article>}):<div className="empty compact"><h2>O livro ainda está vazio.</h2><p>Escolha um capítulo abaixo para começar.</p></div>}</div>
      </div><aside><span className="eyebrow">CAPÍTULOS DISPONÍVEIS</span><h2>Adicionar ao livro</h2><p>Somente capítulos existentes. Nada é copiado ou reescrito.</p><div className="available-list">{available.length?available.map(c=><button key={c.chapter_id} onClick={()=>add(c)}><div><strong>{c.title}</strong><small>{excerpt(c.description)||"Sem descrição curta."}</small></div><b>＋</b></button>):<div className="empty compact"><p>Todos os capítulos já estão no livro.</p></div>}</div></aside></section>
    </>:null}
  </div></main>;
}

const css=`
html,body,#root{min-height:100%;height:auto!important;overflow-y:auto!important}.bae{min-height:100vh;color:var(--hdud-text,#1d2532);font-family:Inter,system-ui,sans-serif}.wrap{max-width:1400px;margin:0 auto;padding:28px 30px 64px}.library-head,.detail-head,.preview-head{display:flex;align-items:center;justify-content:space-between;gap:24px}.library-head{margin-bottom:28px}.library-head h1,.reader h1,.editor-main>h1{font:700 clamp(36px,4vw,58px)/1.02 Georgia,serif;margin:0;color:var(--hdud-text,#172133)}.library-head p{font:17px/1.5 Georgia,serif;margin:12px 0 0;opacity:.66}button{font:700 14px/1 Inter,system-ui,sans-serif;color:inherit;border:1px solid rgba(38,43,49,.14);background:rgba(255,255,255,.72);border-radius:14px;padding:13px 17px;cursor:pointer}button:hover{background:#fff}button:disabled{opacity:.45;cursor:not-allowed}.gold{background:linear-gradient(180deg,#e9bd5b,#d49b29);color:#fff;border-color:#c89026;box-shadow:0 10px 24px rgba(166,116,22,.16)}.preview-action{border-color:rgba(181,126,34,.26);background:rgba(255,250,239,.86)}.unpublish-action{border-color:rgba(165,72,62,.24);background:rgba(255,246,244,.9);color:#94453d}.filters{display:flex;align-items:center;justify-content:space-between;gap:24px;border:1px solid rgba(38,43,49,.12);border-radius:18px;background:rgba(255,255,255,.55);padding:0 18px;margin-bottom:22px}.tabs{display:flex}.tabs button{border:0;background:transparent;border-radius:0;padding:20px 24px;border-bottom:2px solid transparent;font-family:Georgia,serif;font-size:16px}.tabs button.active{color:#b77916;border-bottom-color:#c58a28}.filters input{width:min(320px,42vw);padding:13px 16px;border:1px solid rgba(38,43,49,.13);border-radius:13px;background:#fff;font-size:14px}.book-list{display:grid;gap:16px}.book-row{display:grid;grid-template-columns:120px minmax(0,1fr) 210px 170px;gap:26px;align-items:center;border:1px solid rgba(38,43,49,.12);border-radius:18px;background:rgba(255,255,255,.64);padding:16px}.cover{height:150px;border-radius:10px;display:flex;flex-direction:column;justify-content:space-between;padding:14px;color:#fff;text-align:center;box-sizing:border-box;font-family:Georgia,serif}.cover span{font:700 10px Inter;margin-top:auto;order:2}.cover strong{font-size:18px;line-height:1.12;margin:auto 0}.c0{background:linear-gradient(180deg,#39302d,#b47a29 70%,#2d261f)}.c1{background:linear-gradient(180deg,#eee9e2,#d9d0c5);color:#8d8174}.c2{background:linear-gradient(180deg,#142b40,#0a1724)}.book-copy h2{font:700 24px/1.15 Georgia,serif;margin:0}.book-copy p{font:16px/1.5 Georgia,serif;margin:10px 0;color:var(--hdud-muted,#6d6d6d)}.book-copy small{display:block;color:var(--hdud-muted,#777);margin-bottom:13px}.book-copy em{display:inline-block;border-radius:999px;padding:7px 11px;font-style:normal;font-weight:800;font-size:12px}.book-copy em.published{background:#e7f6ed;color:#258148}.book-copy em.draft{background:#eef3fb;color:#4670a6}.counts{display:grid;gap:18px;border-left:1px solid rgba(38,43,49,.1);border-right:1px solid rgba(38,43,49,.1);padding:8px 22px}.counts>div{display:grid;grid-template-columns:28px 1fr;grid-template-rows:auto auto;align-items:center}.counts b{grid-row:1/3;font-size:22px;opacity:.5}.counts strong{font-size:22px}.counts span{font:13px Georgia,serif;color:var(--hdud-muted,#777)}.row-actions{display:grid;gap:10px}.row-actions button{text-align:left}.hint{text-align:center;margin-top:26px;color:var(--hdud-muted,#777);font-size:13px}.empty{text-align:center;border:1px dashed rgba(38,43,49,.16);border-radius:18px;padding:50px 24px;background:rgba(255,255,255,.45)}.empty h2{font:700 24px Georgia,serif;margin:0 0 8px}.empty p{color:var(--hdud-muted,#777);line-height:1.6}.empty.compact{padding:28px 18px}.notice{position:fixed;right:24px;bottom:24px;z-index:40;background:#fff9ea;border:1px solid #ead39a;border-radius:14px;padding:13px 16px;box-shadow:0 18px 45px rgba(0,0,0,.12);font-weight:800;cursor:pointer}.detail-head{margin-bottom:30px}.detail-head>div,.preview-head-actions{display:flex;gap:10px}.back{background:transparent;border:0;padding-left:0}.reader{max-width:980px;margin:0 auto;background:rgba(255,255,255,.64);border:1px solid rgba(38,43,49,.1);border-radius:22px;padding:clamp(34px,6vw,80px)}.reader>span,.eyebrow,.section-title span{font-size:11px;letter-spacing:.15em;font-weight:900;color:#a16c18}.reader h1{margin-top:14px}.reader h3{font:400 22px/1.5 Georgia,serif;color:var(--hdud-muted,#666)}.reader>p{font:18px/1.75 Georgia,serif;max-width:760px}.reader-rule{height:1px;background:rgba(38,43,49,.12);margin:36px 0}.chapter-reading{display:grid}.chapter-reading>button{border:0;border-radius:0;border-bottom:1px solid rgba(38,43,49,.1);background:transparent;padding:20px 4px;display:grid;grid-template-columns:48px 1fr 26px;text-align:left;align-items:center}.chapter-reading>button>span{font:700 14px Georgia,serif;color:#a16c18}.chapter-reading strong{display:block;font:700 21px/1.2 Georgia,serif}.chapter-reading small{display:block;margin-top:6px;color:var(--hdud-muted,#777);font-size:13px}.editor-grid{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:30px;align-items:start}.editor-main,aside{background:rgba(255,255,255,.62);border:1px solid rgba(38,43,49,.1);border-radius:20px;padding:28px}.editor-main>h1{font-size:42px;margin:10px 0 26px}.editor-main label{display:grid;gap:8px;margin-bottom:16px;font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.08em;color:var(--hdud-muted,#777)}.editor-main input,.editor-main textarea{font:600 16px Inter;color:var(--hdud-text);background:#fff;border:1px solid rgba(38,43,49,.13);border-radius:13px;padding:13px 14px}.editor-main textarea{min-height:110px;resize:vertical}.section-title{display:flex;justify-content:space-between;gap:20px;align-items:end;margin:34px 0 12px;padding-top:26px;border-top:1px solid rgba(38,43,49,.1)}.section-title h2,aside h2{font:700 28px Georgia,serif;margin:5px 0 0}.section-title small,aside>p{color:var(--hdud-muted,#777);line-height:1.5}.selected-list{display:grid}.selected-list article{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:14px;align-items:center;padding:17px 0;border-bottom:1px solid rgba(38,43,49,.1)}.order{font:700 17px Georgia,serif;color:#a16c18}.chapter-copy strong{font:700 18px Georgia,serif;display:block}.chapter-copy span{display:block;color:var(--hdud-muted,#777);font-size:13px;margin-top:5px}.chapter-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.chapter-actions button{padding:8px 10px;font-size:12px}.chapter-actions .remove{color:#9c3a31}.available-list{display:grid;margin-top:18px}.available-list>button{display:flex;justify-content:space-between;gap:12px;text-align:left;border-radius:0;border-width:0 0 1px;background:transparent;padding:16px 2px}.available-list strong{display:block;font:700 17px Georgia,serif}.available-list small{display:block;margin-top:5px;color:var(--hdud-muted,#777);line-height:1.4}.available-list b{color:#b47b1d;font-size:20px}
.book-reader-overlay{position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:rgba(247,240,228,.96);color:var(--hdud-text,#172133);animation:readerFadeIn .16s ease}.book-reader-ambient{position:absolute;inset:-8%;background:radial-gradient(circle at 50% 38%,rgba(255,255,255,.86),rgba(246,237,222,.92) 58%,rgba(238,226,207,.96)),radial-gradient(circle at 50% 40%,transparent 0 33%,rgba(187,155,101,.10) 34% 34.5%,transparent 35% 48%,rgba(187,155,101,.07) 48.5% 49%,transparent 49.5%);filter:blur(.2px);pointer-events:none}.book-reader-toolbar{position:absolute;z-index:5;left:clamp(16px,3vw,46px);right:clamp(16px,3vw,46px);top:clamp(12px,2vh,24px);height:44px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;pointer-events:none}.book-reader-toolbar button{pointer-events:auto}.reader-close{justify-self:start;border:0;background:transparent;padding:10px 12px;font-size:13px}.reader-counter{font:700 12px Georgia,serif;letter-spacing:.12em;color:var(--hdud-muted,#777)}.reader-pdf{justify-self:end;padding:10px 15px;border-color:rgba(181,126,34,.28);background:rgba(255,250,240,.84);color:#9a6718}.book-reader-stage{position:absolute;z-index:3;inset:0;display:grid;grid-template-columns:76px auto 76px;align-items:center;justify-content:center;gap:clamp(12px,3vw,44px);padding:60px 24px 32px;box-sizing:border-box}.reader-sheet-slot{position:relative;display:grid;place-items:start;filter:drop-shadow(0 30px 55px rgba(68,49,24,.16));transition:width .14s ease,height .14s ease}.book-sheet{position:relative;width:620px;height:877px;aspect-ratio:auto;min-height:0;transform-origin:top left;background:#fffdf8;border:1px solid rgba(38,43,49,.11);border-radius:6px 20px 20px 6px;box-shadow:0 28px 70px rgba(76,58,30,.16),-8px 0 0 rgba(255,255,255,.5),-10px 0 20px rgba(80,60,25,.06);overflow:hidden;animation:pageIn .28s ease}.book-sheet:before{content:"";position:absolute;left:0;top:0;bottom:0;width:14px;background:linear-gradient(90deg,rgba(80,60,30,.11),rgba(255,255,255,.06));z-index:2;pointer-events:none}@keyframes pageIn{from{opacity:.35;transform:rotateY(-4deg) translateX(12px)}to{opacity:1;transform:none}}.opening-page{height:100%;box-sizing:border-box;padding:68px 58px;display:flex;flex-direction:column;text-align:center;align-items:center;justify-content:center;font-family:Georgia,serif;background:radial-gradient(circle at 50% 30%,#fffdfa,#f7f0e4 88%)}.opening-page>span{font:900 10px Inter,system-ui;letter-spacing:.24em;color:#a16c18}.opening-page h1{font:700 clamp(42px,6vw,76px)/1 Georgia,serif;margin:24px 0 18px;max-width:620px}.opening-page h2{font:400 clamp(19px,2.3vw,28px)/1.45 Georgia,serif;margin:0;max-width:560px;color:#61636a}.opening-mark{margin:34px 0;color:#b58331;font-size:13px}.opening-page p{max-width:520px;font:400 16px/1.7 Georgia,serif;color:#555961;margin:0}.opening-page small{position:absolute;bottom:34px;font:800 9px Inter;letter-spacing:.16em}.chapter-cover-page{height:100%;box-sizing:border-box;padding:68px 58px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:Georgia,serif}.chapter-cover-page>span{font:900 11px Inter,system-ui;letter-spacing:.22em;color:#a16c18}.chapter-cover-page h1{font:700 clamp(38px,5vw,62px)/1.06 Georgia,serif;margin:28px 0 18px;max-width:520px}.chapter-cover-page h2{font:400 clamp(17px,2vw,23px)/1.5 Georgia,serif;color:#6d6f75;margin:0;max-width:470px}.chapter-cover-mark{width:74px;height:1px;background:#c9a35a;margin-top:38px}.manuscript-page{height:100%;box-sizing:border-box;padding:38px 34px 40px;display:flex;flex-direction:column}.manuscript-body{min-height:0;overflow:hidden;flex:1}.manuscript-body p{font:400 15.5px/26px Georgia,serif;color:#252b35;margin:0 0 13px;text-align:justify;orphans:2;widows:2}.preview-block{break-inside:avoid-page}.preview-block-continuation{break-inside:auto}.chapter-last-page .manuscript-body{overflow:hidden}.manuscript-empty{color:#777!important;font-style:italic!important}.preview-block{display:block}.manuscript-image{width:198px;max-width:38%;margin:2px 16px 9px 0;float:left}.manuscript-image-right{float:right;margin:2px 0 9px 16px}.manuscript-image img{display:block;width:100%;height:auto;max-height:198px;object-fit:contain;border-radius:8px}.preview-clear{clear:both}.content-footer{position:absolute;left:34px;right:34px;bottom:10px;display:flex;flex-direction:column;align-items:center;color:#8b8b8b}.content-footer b{font:700 10px Georgia,serif}.content-footer span{margin-top:3px;font:400 9px Georgia,serif;max-width:72%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pdf-action{width:auto!important;padding:0 15px!important;font-size:12px!important;color:#9a6718;border-color:rgba(181,126,34,.28)!important;background:#fffaf0!important}.page-hit{position:absolute;top:50%;transform:translateY(-50%);width:52px;height:72px;border-radius:999px;padding:0;font:400 35px Georgia,serif;background:rgba(255,255,255,.62);backdrop-filter:blur(8px);box-shadow:0 10px 30px rgba(0,0,0,.06)}.prev-hit{left:18px}.next-hit{right:18px}.preview-foot{max-width:760px;margin:14px auto 0;display:flex;justify-content:space-between;gap:20px;color:var(--hdud-muted,#777);font-size:12px}.preview-foot span{font:700 12px Georgia,serif;color:var(--hdud-text)}.reader-book-sheet{margin:0!important}.reader-nav{position:relative;z-index:6;width:52px;height:72px;border-radius:999px;padding:0;font:400 35px Georgia,serif;background:rgba(255,255,255,.74);backdrop-filter:blur(9px);box-shadow:0 12px 32px rgba(0,0,0,.07)}.reader-nav:disabled{opacity:.28}.reader-hint{position:absolute;z-index:5;left:50%;bottom:10px;transform:translateX(-50%);font:600 10px Inter,system-ui,sans-serif;color:rgba(76,76,76,.58);letter-spacing:.01em;white-space:nowrap}@keyframes readerFadeIn{from{opacity:0}to{opacity:1}}

.book-capability-line{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.book-capability-line span{display:inline-flex;align-items:center;border:1px solid rgba(181,126,34,.22);background:rgba(255,250,240,.72);color:#815817;border-radius:999px;padding:5px 9px;font-size:10px;font-weight:800}
.book-plan-lock{max-width:980px;margin:42px auto;background:rgba(255,255,255,.66);border:1px solid rgba(38,43,49,.10);border-radius:24px;padding:clamp(34px,5vw,68px);text-align:center;box-shadow:0 24px 70px rgba(72,57,39,.08)}.book-plan-lock-kicker{font-size:10px;letter-spacing:.17em;font-weight:900;color:#a16c18}.book-plan-lock h1{font:700 clamp(34px,5vw,58px)/1.04 Georgia,serif;max-width:780px;margin:18px auto}.book-plan-lock>p{font:400 17px/1.75 Georgia,serif;color:var(--hdud-muted,#666);max-width:760px;margin:0 auto}.book-plan-lock-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:30px 0}.book-plan-lock-grid div{border:1px solid rgba(38,43,49,.10);border-radius:16px;padding:18px;background:rgba(255,253,248,.78)}.book-plan-lock-grid strong,.book-plan-lock-grid span,.book-plan-lock-grid small{display:block}.book-plan-lock-grid strong{color:#a16c18;font-size:12px;letter-spacing:.1em}.book-plan-lock-grid span{font:700 17px Georgia,serif;margin-top:7px}.book-plan-lock-grid small{color:var(--hdud-muted,#777);margin-top:6px}
@media(max-width:1050px){.book-row{grid-template-columns:95px minmax(0,1fr) 150px}.cover{height:125px}.row-actions{grid-column:2/4;display:flex}.editor-grid{grid-template-columns:1fr}aside{order:2}.page-hit{width:44px;height:60px}.prev-hit{left:0}.next-hit{right:0}}@media(max-width:720px){.wrap{padding:20px 16px 50px}.library-head,.detail-head,.filters,.preview-head{align-items:stretch;flex-direction:column}.filters{padding:0 12px 14px}.tabs{overflow:auto}.filters input{width:100%;box-sizing:border-box}.book-row{grid-template-columns:78px minmax(0,1fr);gap:14px}.cover{height:105px;padding:9px}.cover strong{font-size:13px}.counts{grid-column:1/3;grid-template-columns:1fr 1fr;border:0;border-top:1px solid rgba(38,43,49,.1);padding:14px 0 0}.row-actions{grid-column:1/3}.selected-list article{grid-template-columns:36px 1fr}.chapter-actions{grid-column:2}.section-title{align-items:flex-start;flex-direction:column}.book-reader-stage{grid-template-columns:44px auto 44px;gap:8px;padding:58px 8px 28px}.reader-nav{width:42px;height:58px;font-size:29px}.book-reader-toolbar{left:10px;right:10px}.reader-close{font-size:12px;padding:8px}.reader-pdf{font-size:11px;padding:9px 11px}.opening-page{padding:42px 28px}.manuscript-page{padding:34px 24px 38px}.content-footer{left:24px;right:24px;bottom:10px}.reader-hint{font-size:9px}}
`;
