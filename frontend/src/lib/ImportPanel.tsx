import {useState} from "react";
import {weekly,pilot} from "./records";
const money=(v:number)=>(v/100).toLocaleString("en-IN",{style:"currency",currency:"INR"});
export function ImportPanel(){
 const [result,set]=useState("");
 return <details className="panel"><summary>Analyse my CSV · Weekly sales or 60-day pilot</summary>
 <p>Files stay in this tab. Sample charts below remain separate. Use anonymous IDs and amounts in INR.</p>
 <input type="file" accept=".csv" onChange={async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{if(file.size>2000000)throw Error("Maximum 2 MB");
 const s=await file.text();
 if(s.trim().startsWith("merchant,")){const r=pilot(s);set("Treatment "+r.t+" · Control "+r.c+" · Difference in mean 60-day changes per merchant: "+money(r.lift)+(r.t===200&&r.c===200?"":" · Outside planned group sizes"));return}
 const r=weekly(s);set(["7 days · GMV "+money(r.sales),"Fees "+money(r.fees),"Failed / pending "+money(r.excluded),"Refunds / disputes "+money(r.loss),"Net contribution "+money(r.net),...r.mix.map(([k,v])=>k+" "+money(v))].join(" · "))
 }catch(err){set(err instanceof Error&&err.name==="Error"?err.message:"Invalid CSV. Check the supplied templates.")}
 }}/><p role="status">{result}</p></details>
}
