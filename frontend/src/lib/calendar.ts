export function calendar(id:string,due:string){
 const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d+Z/,"Z");
 return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Rakshak//Reminder//EN","BEGIN:VEVENT","UID:"+id.replace(/[^a-z0-9-]/gi,"")+"@rakshak.local","DTSTAMP:"+stamp(new Date()),"DTSTART:"+stamp(new Date(due)),"DURATION:PT10M","SUMMARY:Check Rakshak reminder","BEGIN:VALARM","TRIGGER:-PT10M","ACTION:DISPLAY","DESCRIPTION:Open Rakshak","END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n")
}
