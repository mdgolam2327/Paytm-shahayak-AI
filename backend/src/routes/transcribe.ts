import type {RequestHandler} from "express";
import {z} from "zod";
export const transcribe:RequestHandler=async(req,res)=>{
 const key=process.env.GROQ_TRANSCRIPTION_KEY?.trim();
 if(!key){res.sendStatus(503);return}
 const type=req.get("content-type")?.split(";")[0]??"";
 const ext:Record<string,string>={"audio/webm":"webm","audio/mp4":"m4a","audio/ogg":"ogg"};
 if(!ext[type]||!Buffer.isBuffer(req.body)||!req.body.length){res.sendStatus(400);return}
 const form=new FormData();
 form.set("file",new Blob([new Uint8Array(req.body)],{type}),"speech."+ext[type]);
 form.set("model","whisper-large-v3");
 try{
 const response=await fetch("https://api.groq.com/openai/v1/audio/transcriptions",{method:"POST",headers:{Authorization:"Bearer "+key},body:form,signal:AbortSignal.timeout(15000),redirect:"error"});
 if(!response.ok)throw Error();
 res.json(z.object({text:z.string().trim().min(1).max(500)}).parse(await response.json()))
 }catch{res.sendStatus(502)}
}
