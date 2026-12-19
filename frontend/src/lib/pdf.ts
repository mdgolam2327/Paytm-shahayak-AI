import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
export async function extract(file:File,signal:AbortSignal){
 const pdf=await import("pdfjs-dist");
 pdf.GlobalWorkerOptions.workerSrc=worker;
 const data=await file.arrayBuffer();signal.throwIfAborted();
 const task=pdf.getDocument({data,isEvalSupported:false,disableFontFace:true,maxImageSize:12000000});
 const stop=()=>{void task.destroy()};signal.addEventListener("abort",stop);
 try{
 const doc=await task.promise;
 if(doc.numPages>5)throw Error("Use a PDF of up to five pages.");
 const pages:string[]=[];
 for(let i=1;i<=doc.numPages;i++){
 signal.throwIfAborted();
 const page=await doc.getPage(i);
 const content=await page.getTextContent();
 const text=content.items.map(v=>"str" in v?v.str+(v.hasEOL?"\n":" "):"").join("").trim();
 if(!text)throw Error("Image-only PDF page. Upload a bill photo for OCR.");
 pages.push(text);
 }
 const result=pages.join("\n");if(result.length>4000)throw Error("Shorten the PDF to 4000 characters.");
 return result;
 }finally{signal.removeEventListener("abort",stop);if(!signal.aborted)await task.destroy()}
}
