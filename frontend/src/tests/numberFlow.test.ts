import {expect,it} from "vitest";
import {mobile,request} from "../hooks/numberFlow";
it("separates rupees and mobile",()=>expect(request("Send 10 rupees to the number 90000 00000")).toEqual({sum:10,number:"9000000000"}));
it("supports a pause",()=>expect(request("send ten rupees to the number")).toEqual({sum:10,number:""}));
it("reads English digits",()=>expect(mobile("nine zero zero zero zero zero zero zero zero zero")).toBe("9000000000"));
it("accepts a country prefix",()=>expect(mobile("+91 90000-00000")).toBe("9000000000"));
it("does not take a contact",()=>expect(request("send 10 rupees to Ramu")).toBeNull());
it("rejects incomplete digits and negatives",()=>{expect(mobile("900000")).toBe("");expect(request("do not send 10 to number 9000000000")).toBeNull()});
