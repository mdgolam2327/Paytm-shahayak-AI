import {it,expect,vi} from "vitest";
import request from "supertest";
import {parseEnv} from "../config/env.js";
import {createApp} from "../routes/app.js";
it("requires weekly consent and does not invent transactions",async()=>{
 const a=request(createApp(parseEnv({})));
 await a.get("/api/activity").expect(403);
 await a.patch("/api/consent").send({purpose:"weekly_check",is_granted:true}).expect(200);
 expect((await a.get("/api/activity").expect(200)).body).toBeNull()
});
it("requires voice permission and returns only transcription",async()=>{
 const a=request(createApp(parseEnv({})));
 const send=()=>a.post("/api/voice/transcribe").set("Content-Type","audio/webm").send(Buffer.from("fixture"));
 await send().expect(403);
 await a.patch("/api/consent").send({purpose:"voice_assistant",is_granted:true}).expect(200);
 try{
 vi.stubEnv("GROQ_TRANSCRIPTION_KEY","");
 await send().expect(503);
 vi.stubEnv("GROQ_TRANSCRIPTION_KEY","test");
 vi.stubGlobal("fetch",async()=>Response.json({text:"হ্যালো",extra:"omitted"}));
 await send().expect(200,{text:"হ্যালো"});
 }finally{vi.unstubAllGlobals();vi.unstubAllEnvs()}
});
