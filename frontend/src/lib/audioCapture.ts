import {api} from "./api";
export function capture(done:(text:string,error:string)=>void){
 const ctrl=new AbortController(),chunks:Blob[]=[];
 let stream:MediaStream|undefined, recorder:MediaRecorder|undefined,timer:number|undefined;
 function close(){clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop())}
 function cancel(){ctrl.abort();close()}
 function finish(){if(recorder?.state==="recording")recorder.stop();else if(!recorder){cancel();done("","Recording cancelled.")}}
 void (async()=>{
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true});
 if(ctrl.signal.aborted){close();return}
 recorder=new MediaRecorder(stream);
 recorder.ondataavailable=e=>chunks.push(e.data);
 recorder.onerror=()=>{if(!ctrl.signal.aborted){cancel();done("","Recording failed.")}};
 recorder.onstop=async()=>{
 close();if(ctrl.signal.aborted)return;
 try{
 const format=recorder!.mimeType.split(";")[0]!;
 const result=await api.transcribe(new Blob(chunks,{type:format}),ctrl.signal);
 if(!ctrl.signal.aborted)done(result.text,"")
 }catch{if(!ctrl.signal.aborted)done("","Auto voice unavailable. Check the server transcription key or choose a language.")}
 };
 recorder.start();timer=window.setTimeout(finish,15000);
 }catch{close();if(!ctrl.signal.aborted)done("","Microphone unavailable. Choose a language or type.")}
 })();
 return {cancel,finish}
}
