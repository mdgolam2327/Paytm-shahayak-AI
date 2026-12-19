import {it,expect} from "vitest";
import {weekly,pilot} from "./records";
const h="id,date,method,status,amount,fees,cost,leakage\n";
it("excludes failed and stale sales",()=>expect(weekly(h+"a,2026-01-10,UPI,CAPTURED,100,2,30,1\nb,2026-01-10,CARD,FAILED,10,0,0,0\nc,2026-01-03,CARD,CAPTURED,100,0,0,0",Date.parse("2026-01-10"))).toMatchObject({net:6700,excluded:1000}));
const p="merchant,group,baseline60,actual60\na,T,10,20\nb,C,-2,2";
it("adjusts for baseline",()=>expect(pilot(p).lift).toBe(600));
it("rejects duplicates",()=>expect(()=>pilot(p+"\na,T,0,1")).toThrow());
