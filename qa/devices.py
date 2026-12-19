import os
from playwright.sync_api import sync_playwright
import base64
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
 page=b.new_page()
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_default_timeout(8000)
 page.add_init_script("""
 window.liveTracks=[];window.activeMic=false;window.stopCount=0;window.cancelCount=0;
 window.SpeechRecognition=class {start(){window.activeMic=true}abort(){window.activeMic=false;window.stopCount++}}
 Object.defineProperty(window,"speechSynthesis",{value:{cancel(){window.cancelCount++},speak(){}}})
 Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{
 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=480;window.surface=canvas
 let ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,480,480)
 let stream=canvas.captureStream(10);window.liveTracks.push(...stream.getTracks())
 return stream;
 }})
 """)
 page.goto('http://localhost:5173')
 if page.request.get("http://localhost:4000/api/health").json()["mode"]!="single-user-demo":
  raise RuntimeError("Use a fresh local demo server only")
 def click(s):page.get_by_role('button',name=s,exact=True).first.click()
 click('Use demo number');click('Get demo code')
 page.locator('#code').fill('246810');click('Verify & continue')
 click('Scan any QR');click('Enable Document Scan')
 page.get_by_text('Align the QR',exact=False).wait_for()
 page.keyboard.press('Escape')
 assert page.evaluate('liveTracks.some(t=>t.readyState==="live")')
 click('1x Zoom');click('Torch')
 page.get_by_text('Torch unavailable',exact=False).wait_for()
 click('Ask Rakshak AI')
 assert page.evaluate('liveTracks.every(t=>t.readyState==="ended")')
 click('Enable Voice Assistant')
 click('Listen')
 assert page.evaluate('activeMic')
 click('Close')
 assert page.evaluate('!activeMic && stopCount===1')
 page.get_by_text('Align the QR',exact=False).wait_for()
 page.evaluate("""async src=>{const i=new Image();i.src=src;await i.decode();const c=surface; const t=setInterval(()=>c.getContext('2d').drawImage(i,50,50),100);setTimeout(()=>clearInterval(t),4000)}""","data:image/png;base64,"+base64.b64encode(open('qr.png','rb').read()).decode())

 page.get_by_text('Check payment details').wait_for()
 assert page.evaluate('liveTracks.length>=2 && liveTracks.every(t=>t.readyState==="ended")')
 page.get_by_label('Amount (₹)').fill('120')
 click('Yes, check risk');click('Enable Fraud Shield');click('Confirm & Proceed to Secure PIN')
 page.wait_for_url('**/secure-pin')
 page.get_by_text("Demo UPI PIN").wait_for();print(page.evaluate("[activeMic,liveTracks.map(t=>t.readyState),!!document.querySelector('video'),cancelCount]"))
 assert page.evaluate('!activeMic && liveTracks.every(t=>t.readyState==="ended") && !document.querySelector("video") && cancelCount>0')
 assert not errors,errors
 print('Camera QR decode and media teardown passed')
