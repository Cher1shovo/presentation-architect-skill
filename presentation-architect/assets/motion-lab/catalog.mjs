import {readFileSync,writeFileSync} from "node:fs";
import {parseArgs} from "node:util";

const {positionals,values}=parseArgs({
  allowPositionals:true,options:{html:{type:"string"},limit:{type:"string",default:"8"}}
});
const catalog=JSON.parse(readFileSync(new URL("./motion-catalog.json",import.meta.url),"utf8"));

if (values.html) {
  const template=readFileSync(new URL("./catalog.html",import.meta.url),"utf8");
  const data=JSON.stringify(catalog).replaceAll("<","\\u003c");
  writeFileSync(values.html,template.replace("<!-- CATALOG -->",()=>data));
} else {
  const terms=positionals.join(" ").toLowerCase().trim().split(/\s+/).filter(Boolean);
  const limit=Number(values.limit);
  if (!Number.isSafeInteger(limit) || limit<1) throw Error("--limit needs a positive integer");
  const selected=catalog.entries.filter(entry=>{
    const text=[entry.name,entry.repo,entry.category,entry.idea].join(" ").toLowerCase();
    return terms.every(term=>text.includes(term));
  }).slice(0,limit);
  console.log(JSON.stringify(selected,null,2));
}
