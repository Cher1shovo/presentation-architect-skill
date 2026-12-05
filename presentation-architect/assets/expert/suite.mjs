import {spawnSync} from "node:child_process";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {existsSync,readFileSync,writeFileSync} from "node:fs";

const home=dirname(fileURLToPath(import.meta.url));
const inputs=["launch","research","business"];
const [outPath,python,chosen]=process.argv.slice(2);
if(!outPath)throw Error("Usage: node suite.mjs output-directory [venv-python] [launch|research|business]");
if(chosen&&!inputs.includes(chosen))throw Error("Unknown benchmark scenario");
const out=resolve(outPath);
function run(exe,args) {
  const proc=spawnSync(exe,args,{stdio:"inherit",windowsHide:true,env:{
    ...process.env,PYTHONUTF8:"1",PYTHONDONTWRITEBYTECODE:"1"
  }});
  if(proc.error)throw proc.error;
  if(proc.status!==0)throw Error(`${exe} failed: ${proc.status}`);
}
const summaries={};
for(const key of chosen?[chosen]:inputs){
  const brief=resolve(home,"briefs",`${key}.json`);
  const dest=resolve(out,key);
  if(existsSync(resolve(dest,"final.pptx")))throw Error(`Use a fresh output folder for ${key}`);
  run(process.execPath,[resolve(home,"render.mjs"),brief,dest]);
  if(python){
    run(python,[resolve(home,"native.py"),brief,dest]);
    summaries[key]=JSON.parse(readFileSync(resolve(dest,"inspection.json"),"utf8"));
  }
}
if(python)writeFileSync(resolve(out,"suite.json"),JSON.stringify(summaries,null,2));
