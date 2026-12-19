import {contacts} from "../lib/mockData";
import {amount,type Checkout} from "../lib/services";
import {api,type Draft} from "../lib/api";
export const clean=(s:string)=>s.toLowerCase().trim().replace(/[.!?,।]+$/u,"").trim();
export function answer(s:string){
 const v=clean(s);
 if(/^(yes|yes please|yes proceed|হ্যাঁ এগিয়ে যাও|confirm|yes confirm|হ্যাঁ|হ্যা|হাঁ|হা|হ্যাঁ করুন|हाँ|हां|जी हाँ|haan|han|ಹೌದು)$/u.test(v))return "yes";
 if(/^(no|no thanks|no cancel|no cancel it|cancel payment|cancel|stop|না|নাহ|বাতিল|नहीं|नही|ना|nahi|ಇಲ್ಲ)$/u.test(v))return "no";
 return "unknown"
}
export function choice(s:string){
 const v=clean(s);
 if(/^(1|one|first|first one|প্রথম|এক|১|पहला|एक|ಒಂದು|ಮೊದಲನೆಯದು)$/u.test(v))return 0;
 if(/^(2|two|second|second one|দ্বিতীয়|দ্বিতীয়|দুই|২|दूसरा|दो|ಎರಡು|ಎರಡನೆಯದು)$/u.test(v))return 1;
 return -1
}
export async function dialogue(d:Draft,lang:string,signal:AbortSignal,ask:(q:string)=>Promise<string>,finish:Checkout){
 const f=d.extractedFields;
 const tr=(en:string,bn:string,hi:string,kn:string)=>lang.startsWith("bn")?bn:lang.startsWith("hi")?hi:lang.startsWith("kn")?kn:en;
 if(!f.amount||!amount(String(f.amount)))throw Error("Amount unclear. Please repeat the full request.");
 const lookup=(input:string)=>{
 const raw=clean(input);
 const alias:Record<string,string>={"রামু":"ramu","रामू":"ramu","रामु":"ramu","ರಾಮು":"ramu","প্রিয়া":"priya","प्रिया":"priya","রামু কুমার":"ramu kumar","রামু নায়েক":"ramu naik","रामू कुमार":"ramu kumar","रामू नायक":"ramu naik"};
 const name=alias[raw]??raw;
 return contacts.filter(c=>[clean(c.name),clean(c.verifiedName)].includes(name))
 };
 const hear=async(q:string)=>{
 const v=clean(await ask(q));signal.throwIfAborted();
 if(answer(v)==="no")throw Error("Cancelled. No payment started.");
 return v
 };
 let matches=lookup(f.contactName??"");
 let prefix="";
 if(!matches.length&&/^(ramon|raman|ramoo|ramu[.]?|ram o|r amu)$/i.test(clean(f.contactName??""))){
 prefix=tr("No exact match. Did you mean one of these demo contacts? ","নাম মেলেনি। এদের কাউকে বোঝাচ্ছেন? ","नाम नहीं मिला। क्या इनमें से किसी को चुनना है? ","ಹೆಸರು ಹೊಂದಲಿಲ್ಲ. ಇವರಲ್ಲಿ ಯಾರಾದರೂ ಬೇಕೇ? ");
 matches=lookup("ramu")
 }
 for(let i=0;i<3&&!matches.length;i++)matches=lookup(await hear(tr("No match. Say the contact name again, or cancel.","নাম মেলেনি। নাম আবার বলুন অথবা বাতিল বলুন।","नाम फिर से बोलें या नहीं कहें।","ಹೆಸರನ್ನು ಮತ್ತೆ ಹೇಳಿ ಅಥವಾ ಇಲ್ಲ ಎನ್ನಿ.")));
 if(!matches.length)throw Error("Contact not recognised. Cancelled.");
 let c=matches[0]!;
 if(matches.length>1){
 const list=matches.map((m,i)=>(i+1)+". "+m.verifiedName+", "+m.phone.slice(-4).split("").join(" ")).join(". ");
 let picked=false;
 for(let i=0;i<3&&!picked;i++){
 const reply=await hear(prefix+list+". "+tr("Say first, second, or cancel.","প্রথম, দ্বিতীয় অথবা বাতিল বলুন।","पहला, दूसरा या नहीं कहें।","ಮೊದಲನೆಯದು, ಎರಡನೆಯದು ಅಥವಾ ಇಲ್ಲ ಹೇಳಿ."));
 const selected=matches.find(m=>lookup(reply).length===1&&lookup(reply)[0]===m)??matches[choice(reply)];
 if(selected){c=selected;picked=true}
 }
 if(!picked)throw Error("Recipient unclear. Cancelled.");
 }
 const risk=await api.risk(f.amount,c.upiId,true,d.detectedLocale);
 signal.throwIfAborted();
 if(risk.riskLevel==="HIGH"||risk.score>=60)throw Error("High risk. Checkout blocked.");
 const summary=c.verifiedName+", "+c.phone.slice(-4).split("").join(" ")+". ₹"+f.amount+". "+risk.riskLevel+" risk "+risk.score+"/100. ";
 const q=summary+tr("Demo contact match. Continue to PIN? Say yes or no.","ডেমো কন্টাক্ট মিলেছে। পিন পেজে যাব? হ্যাঁ বা না বলুন।","डेमो संपर्क मिला। पिन पेज खोलूँ? हाँ या नहीं।","ಡೆಮೊ ಸಂಪರ್ಕ ಸಿಕ್ಕಿದೆ. ಪಿನ್ ಪುಟ ತೆರೆಯಲೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ.");
 let reply="unknown";
 for(let i=0;i<3&&reply==="unknown";i++)reply=answer(await hear(q));
 signal.throwIfAborted();
 if(reply!=="yes")throw Error(reply==="no"?"Cancelled.":"Confirmation unclear. No payment started.");
 finish({name:c.verifiedName,amount:f.amount,vpa:c.upiId,verified:true,detail:c.phone});
 return true
}
