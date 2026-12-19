import os
from playwright.sync_api import sync_playwright
import os,traceback
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
 page=b.new_page(viewport={'width':1280,'height':840})
 page.set_default_timeout(8000)
 errors=[];requests=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:requests.append(r.url))
 page.on('console',lambda m:print(m.type,m.text[:140]) if m.type=='error' else None)
 page.goto('http://localhost:5173')
 if page.request.get("http://localhost:4000/api/health").json()["mode"]!="single-user-demo":
  raise RuntimeError("Use a fresh local demo server only")
 def click(s):page.get_by_role('button',name=s,exact=True).first.click()
 def link(s):page.get_by_role('link',name=s,exact=True).first.click()
 def fill(label,s):page.get_by_label(label,exact=True).first.fill(s)
 def wait(s):page.get_by_text(s,exact=False).first.wait_for()
 def widths(name):
  for w in [360,390,768,1024,1280,1440]:
   page.set_viewport_size({'width':w,'height':840})
   page.wait_for_timeout(90)
   assert page.evaluate('document.documentElement.scrollWidth')==w,(name,w)
   assert page.evaluate('!document.querySelector(".workspace")||document.querySelector(".workspace").scrollWidth<=document.querySelector(".workspace").clientWidth'),(name,w)
   if w in (360,1280):page.screenshot(path=name+str(w)+'.png',full_page=True)
 def pin(n):
  page.wait_for_url('**/secure-pin')
  wait('Demo UPI PIN')
  if n==4:widths('pin')
  if n==6:click('6 digits')
  count=len(requests)
  click('9');wait('Try the demo sequence')
  for i in range(n):click(str(i+1))
  click('Finish simulation')
  wait('Demo payment successful')
  assert len(requests)==count,requests[count:]
  click('Return home')
  page.wait_for_selector('.home')
 try:
  click('Use demo number');click('Get demo code')
  page.locator('#code').fill('246810');click('Verify & continue')
  click('Scan any QR')
  click('Enable Document Scan')
  wait('Camera unavailable')
  widths('scanner')
  click('My QR');page.wait_for_selector('.scan-overlay img')
  page.locator('.scan-overlay img').screenshot(path='qr.png')
  click('Close');click('Gallery')
  page.locator('input[type=file]').set_input_files('qr.png')
  wait('me.demo@ptsbi')
  fill('Amount (₹)','55')
  click('Yes, check risk');click('Enable Fraud Shield');click('Confirm & Proceed to Secure PIN')
  pin(4)
  print('QR, consent and PIN passed')
  click('Scan any QR');fill('Enter Mobile Number to Pay','9876543210');click('Continue with mobile');fill('Amount (₹)','100');click('Check risk');click('Confirm & Proceed to Secure PIN');pin(6)
  link('Disputes')
  page.locator('[name=consent]').check();click('Generate evidence pack');wait('DEMO-RF-850')
  widths('dispute')
  page.get_by_label('I reviewed',exact=False).check()
  with page.expect_download():click('Export evidence JSON')
  page.locator('select').first.select_option(index=1)
  click('Generate evidence pack');wait('SIMULATED_SUCCESS')
  print('disputes passed')
  link('Business');wait('Estimated net contribution');widths('biz')
  link('Open business analyst');wait('Product sales & demand')
  widths('analyst')
  for q in ['Last 30 Days Summary','Profit/Loss Forecast','Top Demand Products','Slow-Moving Stock']:
   click(q);page.wait_for_timeout(250)
  assert page.locator('.chat-turn').count()==4
  assert page.locator('.recharts-wrapper').count()==3
  click('Save reminder');click('Done');click('Reopen');click('Edit');fill('Reminder title','Edited reminder');click('Save changes');wait('Edited reminder');click('Delete');click('Confirm delete')
  fill('Reminder title','Check sales');click('Add reminder');wait('Check sales')
  print('business and reminders passed')
  link('Scan');click('Ask Rakshak AI');click('Enable Voice Assistant')
  fill('Scanner assistant','Send ₹100 to Priya');click('Go');click('Review details →')
  wait('Priya Rao')
  click('Close')
  click('Scan any QR');click('Gallery')
  fill('QR or bill text','upi://pay?pa=abc@ptsbi&am=10&am=20');click('Inspect details');wait('Warning')
  assert page.get_by_role('button',name='Yes, check risk').is_disabled()
  click('No, discard')
  click('Gallery')
  page.evaluate("""()=>{const c=document.createElement('canvas');c.width=900;c.height=300;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,900,300);g.fillStyle='#000';g.font='48px Arial';g.fillText('UPI ID: shop@ptsbi',50,110);g.fillText('Amount: 500',50,210);document.body.append(c);c.style='position:fixed;z-index:99;top:0;left:0'}""")
  page.locator('canvas').last.screenshot(path='bill.png')
  page.evaluate("document.querySelector('canvas').remove()")
  page.locator('input[type=file]').set_input_files('bill.png')
  page.get_by_text('Check payment details').wait_for(timeout=25000)
  print(page.locator('.scan-overlay').inner_text())
  assert page.get_by_label('Amount (₹)').input_value()=='500'
  assert not errors,errors
  print('passed')
 except:
  print('Browser errors',errors)

  page.screenshot(path='fail.png')
  raise
 finally:b.close()
