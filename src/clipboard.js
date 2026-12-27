// Copy text. Some browsers offer the Clipboard API but refuse the write, so a refusal
// falls through to the older textarea copy. Returns false when neither works.
export async function copyText(text,{nav=globalThis.navigator,doc=globalThis.document}={}){
  if(nav?.clipboard?.writeText){
    try{await nav.clipboard.writeText(text);return true}catch{}
  }
  try{
    const area=doc.createElement('textarea');
    area.value=text;
    area.setAttribute('readonly','');
    area.style.position='fixed';
    area.style.opacity='0';
    doc.body.appendChild(area);
    area.select();
    const copied=doc.execCommand('copy');
    area.remove();
    return Boolean(copied);
  }catch{return false}
}
