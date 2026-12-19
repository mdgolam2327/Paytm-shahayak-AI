import {answer,clean} from "./dialogue";
import {api} from "../lib/api";
import {amount,type Checkout} from "../lib/services";
const digits:Record<string,string>={zero:"0",oh:"0",one:"1",two:"2",three:"3",four:"4",five:"5",six:"6",seven:"7",eight:"8",nine:"9"};
const normalize=(s:string)=>clean(s).replace(/[০-৯०-९೦-೯]/gu,c=>String(c.charCodeAt(0)-(c>="೦"?0xce6:c>="০"?0x9e6:0x966)));
export function mobile(s:string){
 const v=normalize(s).replace(/^(?:the )?(?:(?:phone|mobile) )?number\s*/,"").replace(/\b(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)\b/g,w=>digits[w]!).replace(/[\s(),-]/g,"").replace(/^\+?91(?=\d{10}$)/,"");
 return /^[6-9]\d{9}$/.test(v)?v:""
}
export function request(s:string){
 const t=normalize(s);
 const m=t.match(/^(?:please\s+)?(?:send|pay|transfer)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?|ten|twenty|fifty|one hundred)\s*(?:rupees?|rs\.?|inr)?\s+to\s+(.+)$/);
 if(!m)return null;
 const dest=m[2]!.replace(/^the\s+/,"");
 if(!/^(?:(?:mobile|phone)\s+)?number\b|^mobile\b|^phone\b|^[+(\d]|^(?:six|seven|eight|nine)\b/.test(dest))return null;
 const words:Record<string,string>={ten:"10",twenty:"20",fifty:"50","one hundred":"100"};
 return {sum:amount(words[m[1]!]??m[1]!),number:mobile(dest.replace(/^(?:(?:phone|mobile)\s*)?(?:number)?[,: ]*/,""))}
}
export async function numberFlow(input:string,signal:AbortSignal,ask:(s:string)=>Promise<string>,finish:Checkout){
 const req=request(input);
 if(!req)return false;
 if(!req.sum)throw Error("Amount unclear. Please repeat the full request.");
 let n=req.number;
 async function hear(q:string){
 const v=await ask(q);signal.throwIfAborted();
 if(answer(v)==="no")throw Error("Cancelled. No payment started.");
 return v
 }
 for(let i=0;!n&&i<3;i++)n=mobile(await hear("Say the ten digit demo mobile number, one digit at a time, or cancel."));
 if(!n)throw Error("Recipient unclear. Cancelled.");
 const name="Demo mobile •••• "+n.slice(-4);
 const vpa="mobile.demo@ptsbi";
 const risk=await api.risk(req.sum,vpa,false,"en-IN");
 signal.throwIfAborted();
 if(risk.riskLevel==="HIGH"||risk.score>=60)throw Error("High risk. Checkout blocked.");
 const prompt="Unverified demo number ending "+n.slice(-4).split("").join(" ")+". "+req.sum+" rupees. "+risk.riskLevel+" risk, "+risk.score+" out of 100. Continue to demo PIN? Say yes or no.";
 for(let i=0;i<3;i++){
 const v=await hear(prompt);signal.throwIfAborted();
 if(answer(v)==="yes"){finish({name,amount:req.sum,vpa,verified:false,detail:name});return true}
 }
 throw Error("Confirmation unclear. No payment started.")
}
