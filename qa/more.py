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

 fill('Search for Contacts to pay','kumar')
 page.locator('.matches button').first.click()
 assert page.locator('dialog .choices button').count()==1
 click('Close')
 fill('Search for Contacts to pay','Trains')
 page.locator('.matches button').first.click()
 assert page.get_by_role('button',name='Trains',exact=True).get_attribute('aria-pressed')=='true'
 page.locator('.weekly').click()
 page.get_by_role('switch',name='Weekly Money Check').click()
 page.wait_for_timeout(250)
 page.get_by_text('Return home →').click()
 click('See All Services')
 click('Set Reminder')
 fill('Reminder title','Buy class supplies')
 fill('Due date and time','2030-01-05T10:30')
 click('Save reminder')
 page.get_by_text('Reminder saved').wait_for()
 click('Close')
 page.get_by_text('1 saved',exact=False).wait_for()
 click('IRCTC PNR Status')
 fill('10-digit sample PNR','1234567891')
 click('Check sample status')
 page.get_by_text('Confirmed',exact=False).wait_for()
 click('Close')
 click('Claim Deals')
 page.locator('.deal').first.click()
 page.get_by_text('Saved',exact=True).first.wait_for()
 click('Close')
 assert not errors,errors
 print('Search, reminders, weekly counts, PNR and deals passed')
 b.close()
