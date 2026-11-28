const express = require("express");
const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");

dotenv.config();
const app = express();
app.use(express.json({limit:"5mb"}));
app.use(express.static(path.join(__dirname,"public")));

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname,'data');
const STATE_FILE = path.join(DATA_DIR,'state.json');
fs.mkdirSync(DATA_DIR,{recursive:true});
const blankState={customers:[],suppliers:[],items:[],projects:[],sales:[],pos:[],invoices:[],payments:[],cash:[],workers:[],docs:[],adminPasswordHash:'',settings:{businessName:'Athar Jaya Kontruksi',address:'Jl. Raya Serang Km24, Griya Sutera Balaraja Blok D9/15 Talagasari, Balaraja, Kab. Tangerang Banten.',npwp:'1000 0000 1149 4009',phone:'085199687039',email:'atharjayakontruksi@gmail.com',bank:'BCA',accountNumber:'7112993862',accountName:'Athar Jaya Kontruksi PT',defaultTax:'PPN 11%',showLogo:'yes',logo:'',footer:'Mohon melakukan pembayaran sesuai nominal dan jatuh tempo yang tercantum.'}};
function readState(){try{return JSON.parse(fs.readFileSync(STATE_FILE,'utf8'))}catch(e){fs.writeFileSync(STATE_FILE,JSON.stringify(blankState,null,2));return structuredClone(blankState)}}
function writeState(state){const tmp=STATE_FILE+'.tmp';fs.writeFileSync(tmp,JSON.stringify(state,null,2));fs.renameSync(tmp,STATE_FILE)}

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`;
const META_API_VERSION = process.env.META_API_VERSION || "v27.0";
const META_TOKEN = process.env.META_ACCESS_TOKEN || "";
const META_PHONE_NUMBER_ID = process.env.META_PHONE_NUMBER_ID || "";
const META_DOCUMENT_TEMPLATE = process.env.META_DOCUMENT_TEMPLATE || "";
const crypto = require("crypto");
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "AdminAJK2026!";
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) { const hash = crypto.scryptSync(String(password), salt, 64).toString('hex'); return `${salt}:${hash}`; }
function verifyPassword(password, stored) { try { const [salt,hash] = String(stored||'').split(':'); if(!salt||!hash) return false; const actual=crypto.scryptSync(String(password), salt, 64).toString('hex'); return crypto.timingSafeEqual(Buffer.from(actual,'hex'),Buffer.from(hash,'hex')); } catch(e){ return false; } }
function currentState(){ const st=readState(); if(!st.adminPasswordHash){ st.adminPasswordHash=hashPassword(ADMIN_PASSWORD); writeState(st); } return st; }
const sessions = new Map();
function auth(req,res,next){ const h=String(req.headers.authorization||""); const token=h.startsWith("Bearer ")?h.slice(7):""; if(!token || !sessions.has(token)) return res.status(401).json({error:"Sesi tidak valid. Silakan login."}); next(); }
function newToken(){return crypto.randomBytes(24).toString("hex");}

function normalizePhone(v){
  let n=String(v||"").replace(/\D/g,"");
  if(n.startsWith("0")) n="62"+n.slice(1);
  if(!n.startsWith("62")) n="62"+n;
  return n;
}
function rupiah(n){
  return new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
}
function esc(s){return String(s??"").replace(/[&<>]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[m]));}

async function makeDocumentPdf(kind, d){
  const s={...blankState.settings,...(d.settings||{})};
  const pdf=await PDFDocument.create();
  const page=pdf.addPage([595,842]);
  const font=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  let y=800;
  const blue=rgb(0.03,0.24,0.52), gold=rgb(0.82,0.57,0.04);
  page.drawText(String(s.businessName||"Athar Jaya Kontruksi").slice(0,36),{x:45,y,size:18,font:bold,color:blue});
  page.drawText(String(s.address||"").slice(0,62),{x:45,y:y-16,size:8,font});
  if(s.npwp) page.drawText("NPWP: "+String(s.npwp).slice(0,38),{x:45,y:y-28,size:8,font});
  page.drawText(kind==="PO"?"PURCHASE ORDER":"INVOICE",{x:410,y,size:15,font:bold,color:blue});
  page.drawText(d.no||"-",{x:430,y:y-18,size:9,font});
  y-=58;
  page.drawLine({start:{x:45,y},end:{x:550,y},thickness:1,color:gold});
  y-=18;
  const partner=kind==="PO" ? (d.supplierName||"-") : (d.customerName||"-");
  const labels=kind==="PO"
    ? [["Supplier",partner],["Tanggal",d.date||"-"],["Proyek",d.projectName||"-"],["Alamat Kirim",d.ship||"-"]]
    : [["Customer",partner],["Tanggal",d.date||"-"],["Proyek",d.projectName||"-"],["Jatuh Tempo",d.due||"-"]];
  let x=45;
  for(let i=0;i<labels.length;i++){
    const xx=i%2?305:45, yy=y-Math.floor(i/2)*38;
    page.drawText(labels[i][0],{x:xx,y:yy,size:8,font:bold});
    page.drawText(String(labels[i][1]).slice(0,42),{x:xx,y:yy-12,size:9,font});
  }
  y-=78;
  const cols=[45,76,285,335,405,480,550];
  ["No","Item / Jasa","Qty","Satuan","Harga","Jumlah"].forEach((t,i)=>page.drawText(t,{x:cols[i],y,size:8,font:bold}));
  y-=5; page.drawLine({start:{x:45,y},end:{x:550,y},thickness:1,color:rgb(.5,.5,.5)}); y-=15;
  for(let i=0;i<(d.rows||[]).length;i++){
    const r=d.rows[i];
    page.drawText(String(i+1),{x:cols[0],y,size:8,font});
    page.drawText(String(r.name||"").slice(0,31),{x:cols[1],y,size:8,font});
    page.drawText(String(r.qty||0),{x:cols[2],y,size:8,font});
    page.drawText(String(r.unit||"").slice(0,10),{x:cols[3],y,size:8,font});
    page.drawText(rupiah(r.price),{x:cols[4],y,size:8,font});
    page.drawText(rupiah(r.total),{x:cols[5],y,size:8,font});
    y-=18;
    if(y<210){page.drawText("...",{x:45,y,size:8,font});break;}
  }
  y=Math.min(y,330);
  const tx=385;
  page.drawText("DPP / Subtotal",{x:tx,y,size:9,font}); page.drawText(rupiah(d.dpp),{x:485,y,size:9,font});
  y-=16; page.drawText("PPN 11%",{x:tx,y,size:9,font}); page.drawText(rupiah(d.ppn),{x:485,y,size:9,font});
  y-=19; page.drawLine({start:{x:tx,y},end:{x:550,y},thickness:1,color:blue}); y-=16;
  page.drawText("TOTAL",{x:tx,y,size:11,font:bold,color:blue}); page.drawText(rupiah(d.total),{x:480,y,size:11,font:bold,color:blue});
  if(kind!=="PO"){
    y-=42;
    page.drawText("Rekening Pembayaran",{x:45,y,size:9,font:bold});
    const pay=[s.bank,s.accountNumber,s.accountName].filter(Boolean).join(" ");
    if(pay) page.drawText(String(pay).slice(0,62),{x:45,y:y-14,size:9,font});
    if(s.npwp) page.drawText("NPWP "+String(s.npwp).slice(0,38),{x:45,y:y-28,size:9,font});
  }
  y=55; page.drawText(String(s.businessName||"Athar Jaya Kontruksi").slice(0,30),{x:400,y,size:8,font}); page.drawText("____________________",{x:405,y:y-45,size:8,font});
  return await pdf.save();
}

app.post("/api/login",(req,res)=>{const {username,password}=req.body||{}; const st=currentState(); if(username!==ADMIN_USER || !verifyPassword(password,st.adminPasswordHash)) return res.status(401).json({error:"Username atau password salah."}); const token=newToken(); sessions.set(token,{username,createdAt:Date.now()}); res.json({ok:true,token,username});});
app.post("/api/logout",auth,(req,res)=>{const h=String(req.headers.authorization||""); const token=h.startsWith("Bearer ")?h.slice(7):""; sessions.delete(token); res.json({ok:true});});
app.get("/api/me",auth,(req,res)=>res.json({ok:true,username:ADMIN_USER}));
app.get("/api/state",auth,(req,res)=>{const st=readState(); delete st.adminPasswordHash; res.json({ok:true,state:st})});
app.put("/api/state",auth,(req,res)=>{try{const old=readState(); const incoming=req.body||{}; incoming.adminPasswordHash=old.adminPasswordHash||hashPassword(ADMIN_PASSWORD); writeState(incoming);res.json({ok:true})}catch(e){res.status(500).json({error:e.message})}});
app.post("/api/admin/change-password",auth,(req,res)=>{try{const {currentPassword,newPassword}=req.body||{}; const st=currentState(); if(!verifyPassword(currentPassword,st.adminPasswordHash)) return res.status(400).json({error:"Password lama salah."}); if(String(newPassword||'').length<10) return res.status(400).json({error:"Password baru minimal 10 karakter."}); st.adminPasswordHash=hashPassword(newPassword); writeState(st); res.json({ok:true,message:"Password admin berhasil diubah."});}catch(e){res.status(500).json({error:e.message})}});
app.get("/api/health",(req,res)=>res.json({ok:true,whatsappConfigured:Boolean(META_TOKEN&&META_PHONE_NUMBER_ID)}));

app.get("/api/documents/:kind/:no.pdf", async (req,res)=>{
  // This endpoint is for the WhatsApp document link.
  // In production, persist document JSON in a server database.
  return res.status(404).json({error:"Document persistence is not configured. The v5 frontend currently keeps transaction data in the browser."});
});

async function sendMetaDocument({to,pdfBuffer,filename,caption}){
  if(!META_TOKEN || !META_PHONE_NUMBER_ID) throw new Error("Meta WhatsApp Cloud API belum dikonfigurasi.");
  // Upload PDF as media.
  const form = new FormData();
  form.append("messaging_product","whatsapp");
  form.append("file",new Blob([pdfBuffer],{type:"application/pdf"}),filename);
  const mediaResp=await fetch(`https://graph.facebook.com/${META_API_VERSION}/${META_PHONE_NUMBER_ID}/media`,{
    method:"POST",headers:{Authorization:`Bearer ${META_TOKEN}`},body:form
  });
  const media=await mediaResp.json();
  if(!mediaResp.ok) throw new Error(media.error?.message||"Upload PDF ke WhatsApp gagal.");
  const payload={messaging_product:"whatsapp",to,type:"document",document:{id:media.id,filename,caption}};
  const msgResp=await fetch(`https://graph.facebook.com/${META_API_VERSION}/${META_PHONE_NUMBER_ID}/messages`,{
    method:"POST",headers:{Authorization:`Bearer ${META_TOKEN}`,"Content-Type":"application/json"},body:JSON.stringify(payload)
  });
  const msg=await msgResp.json();
  if(!msgResp.ok) throw new Error(msg.error?.message||"Pengiriman WhatsApp gagal.");
  return msg;
}

app.post("/api/whatsapp/send-invoice",async(req,res)=>{
  try{
    const d=req.body.document||{}, to=normalizePhone(req.body.recipient);
    const pdf=await makeDocumentPdf("INVOICE",{...d,customerName:req.body.recipientName,projectName:d.projectName||"",settings:req.body.settings});
    const result=await sendMetaDocument({to,pdfBuffer:pdf,filename:`${d.no||"invoice"}.pdf`,caption:`Invoice ${d.no||""} - Athar Jaya Kontruksi. Total ${rupiah(d.total)}.`});
    res.json({ok:true,result});
  }catch(e){res.status(400).json({error:e.message});}
});

app.post("/api/whatsapp/send-po",async(req,res)=>{
  try{
    const d=req.body.document||{}, to=normalizePhone(req.body.recipient);
    const pdf=await makeDocumentPdf("PO",{...d,supplierName:req.body.recipientName,projectName:d.projectName||"",settings:req.body.settings});
    const result=await sendMetaDocument({to,pdfBuffer:pdf,filename:`${d.no||"PO"}.pdf`,caption:`PO ${d.no||""} - Athar Jaya Kontruksi. Total ${rupiah(d.total)}.`});
    res.json({ok:true,result});
  }catch(e){res.status(400).json({error:e.message});}
});

app.listen(PORT,()=>console.log(`Athar Jaya Web App running at http://localhost:${PORT}`));
