import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
 page=b.new_page(viewport={'width':1280,'height':820})
 page.set_default_timeout(8000)
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.goto('http://localhost:5173')
 if page.request.get("http://localhost:4000/api/health").json()["mode"]!="single-user-demo":
  raise RuntimeError("Use a fresh local demo server only")
 def click(s):page.get_by_role('button',name=s,exact=True).first.click()
 def fill(label,s):page.get_by_label(label,exact=True).first.fill(s)
 def widths(name):
  for w in [360,390,768,1024,1280,1440]:
   page.set_viewport_size({'width':w,'height':820})
   assert page.evaluate('document.documentElement.scrollWidth')==w,(name,w)
   assert page.evaluate('document.querySelector(".workspace").scrollWidth<=document.querySelector(".workspace").clientWidth'),(name,w)
   if w in (360,1280):page.screenshot(path=name+str(w)+'.png',full_page=True)
 click('Use demo number');click('Get demo code')
 page.locator('#code').fill('246810');click('Verify & continue')
 page.wait_for_selector('.home')
 widths('dashboard')
 click('₹10 to Ramu');click('Enable Voice Assistant');click('Go')
 click('Review details →')
 page.get_by_text('Ramu Kumar',exact=False).first.wait_for()
 page.locator('dialog .choices button').first.click()
 click('Check risk');click('Enable Fraud Shield')
 click('Confirm & Proceed to Secure PIN')
 page.wait_for_url('**/secure-pin');click('Cancel and return home')
 click('Electricity Bill')
 fill('Consumer ID','12345678');fill('Amount (₹)','345.80')
 click('Check risk');page.get_by_text('LOW risk',exact=False).wait_for();click('Close')
 page.get_by_label('Round Trip').check();fill('From','Bengaluru');fill('To','Delhi')
 click('Swap cities');click('Search Flights')
 page.locator('.results button').first.click();click('Confirm & Proceed to Secure PIN');click('Cancel and return home')
 for tab in ['Bus','Trains','Hotels']:
  click(tab)
  if tab=='Hotels':fill('City','Goa')
  else:fill('From','Bengaluru');fill('To','Delhi')
  click('Search '+('Buses' if tab=='Bus' else tab));page.wait_for_selector('.results button')
 click('Gold Round-Up');fill('Spend to round up to the next ₹10','112');click('Check risk')
 page.get_by_text('₹8 · Gold Round-Up').wait_for();click('Close')
 click('Loan');page.wait_for_selector('output');click('Close')
 click('See All Services');widths('services');click('Close')
 page.set_viewport_size({'width':360,'height':820})
 for el in page.locator('.tiles button').all():
  if el.inner_text()=='Scan any QR':continue
  el.click()
  page.wait_for_selector('dialog')
  assert page.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth"),el.inner_text()
  click('Close')
 assert not errors,errors
 print('Browser tests passed')
 b.close()
