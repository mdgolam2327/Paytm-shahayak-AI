import {z} from "zod";
const cash=z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).transform(v=>Math.round(Number(v)*100));
const id=z.string().regex(/^[\w-]{1,48}$/);
function rows(s:string,header:string){
 const [h,...lines]=s.trim().split(/\r?\n/);
 if(h!==header||!lines.length||lines.length>10000)throw Error("Check CSV header and row count (1–10000).");
 const seen=new Set<string>();
 return lines.map(line=>{const a=line.split(",").map(v=>v.trim());if(seen.has(a[0]!))throw Error("Duplicate ID");seen.add(a[0]!);return a})
}
export function weekly(s:string,now=Date.now()){
 let sales=0,fees=0,loss=0,cost=0,excluded=0,count=0;
 const mix=new Map<string,number>();
 for(const row of rows(s,"id,date,method,status,amount,fees,cost,leakage")){
 const [,date,method,status,a,f,c,l]=z.tuple([id,z.iso.date(),id,z.enum(["CAPTURED","FAILED","PENDING"]),cash,cash,cash,cash]).parse(row);
 const age=Math.floor((now+19800000)/86400000)-Date.parse(date)/86400000;
 if(age<0||age>6)continue;
 count++;
 if(status==="CAPTURED"){sales+=a;fees+=f;loss+=l;cost+=c;mix.set(method,(mix.get(method)??0)+a)}
 else{if(f+c+l)throw Error("Use zero deductions for uncaptured sales.");excluded+=a}
 }
 if(!count)throw Error("No entries in the last seven Indian calendar days.");
 return {sales,fees,loss,excluded,net:sales-fees-cost-loss,mix:[...mix]}
}
export function pilot(s:string){
 const groups={T:[] as number[],C:[] as number[]};
 const signed=z.string().regex(/^-?\d{1,8}(\.\d{1,2})?$/).transform(v=>Math.round(Number(v)*100));
 for(const row of rows(s,"merchant,group,baseline60,actual60")){
 const [,group,b,a]=z.tuple([id,z.enum(["T","C"]),signed,signed]).parse(row);
 groups[group].push(a-b)
 }
 function avg(a:number[]){if(!a.length)throw Error("Both groups required");return a.reduce((x,y)=>x+y,0)/a.length}
 return {lift:avg(groups.T)-avg(groups.C),t:groups.T.length,c:groups.C.length}
}
