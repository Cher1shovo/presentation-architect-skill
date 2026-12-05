import assert from "node:assert/strict";
import {test} from "node:test";
import {loadPlan,uncertainty,validate} from "./storyboard.mjs";
import {estimatedPoints,summaryMode} from "./summary-layout.mjs";
import {costco,quartet} from "./data.mjs";
import {planRepair,repairCheck} from "./refinement.mjs";

const issueRoutes = [
  [{authorization:true,testable:true},"authorize"],
  [{material:true,userOnly:true},"ask"],
  [{evidence:"weak"},"assume-and-disclose"],
  [{material:true,alternatives:2},"compare"],
  [{testable:true,material:true},"test"],
  [{evidence:"enough"},"default"]
];
test("uncertainty routes evidence, permission and user input",()=>{
  for(const [issue,route] of issueRoutes) assert.equal(uncertainty(issue),route);
});
test("all briefs validate and missing required information blocks dependent work",()=>{
  for(const name of ["launch","research","business"]){
    const plan=loadPlan(new URL(`./briefs/${name}.json`,import.meta.url));
    assert.equal(plan.brief.kind,name);
  }
  const plan=loadPlan(new URL("./briefs/launch.json",import.meta.url));
  plan.decisions[0].issue={material:true,userOnly:true};
  assert.throws(()=>validate(plan),/Awaiting ask/);
});
test("source references accept local evidence and reject missing references and Morph anchors",()=>{
  const plan=loadPlan(new URL("./briefs/launch.json",import.meta.url));
  plan.pages[3].marker="different";
  assert.throws(()=>validate(plan),/shared anchor/);
  plan.pages[3].marker="pedestrian";
  plan.pages[0].sources=["missing"];
  assert.throws(()=>validate(plan),/Missing evidence/);
  plan.sources.missing={title:"User-supplied brief",origin:"Workshop notes, page 2"};
  assert.equal(validate(plan),plan);
  delete plan.sources.missing.origin;
  assert.throws(()=>validate(plan),/local evidence description/);
});
test("short labels keep the original columns, wide labels use rows",()=>{
  const width=11.81/3-.29;
  assert.equal(summaryMode([["提前量",""],["Misses",""],["延时",""]],width,26), "columns");
  for(const heading of ["消息过期后的车端提示策略","复核拟合对诊断的敏感性","销售规模与会员费的变化",
    "A long cross-team decision label","Existing\nline break"]){
    assert.equal(summaryMode([["基准",""],[heading,""]],width,26),"rows",heading);
  }
  assert(estimatedPoints("会员费",26)>estimatedPoints("fee",26));
});
test("brief data reproduces chart and summary values",()=>{
  const avg=v=>v.reduce((sum,x)=>sum+x,0)/v.length;
  for(const [x,y] of quartet) {
    assert.equal(x.length,11);
    const mx=avg(x),my=avg(y);
    const xx=x.reduce((s,v)=>s+(v-mx)**2,0);
    const yy=y.reduce((s,v)=>s+(v-my)**2,0);
    const xy=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0);
    assert.equal((xy/xx).toFixed(2),"0.50");
    assert.equal((xy/Math.sqrt(xx*yy)).toFixed(2),"0.82");
  }
  const growth=pair=>((pair[1]/pair[0]-1)*100).toFixed(1);
  assert.equal(growth(costco.revenue),"8.2");
  assert.equal(growth(costco.operatingIncome),"11.8");
  assert.equal(growth(costco.fees),"10.3");
  const margins=costco.operatingIncome.map((v,i)=>100*v/costco.revenue[i]);
  assert.equal((margins[1]-margins[0]).toFixed(2),"0.12");
  assert.deepEqual(costco.netSales.map((n,i)=>n+costco.fees[i]),costco.revenue);
});
test("work-level repair changes layout only, and rolls back an invalid improvement",()=>{
  const plan=loadPlan(new URL("./briefs/launch.json",import.meta.url));
  const inspection={deck:plan.title,slides:5,package:{motion:["cut","cut","cut","morph","cut"]},
    findings:[{slide:5,shape:"pa:item-2",kind:"text-overflow"}]};
  const repair=planRepair(plan,inspection);
  assert.equal(repair.candidate.pages[4].summaryLayout,"rows");
  assert.equal(plan.pages[4].summaryLayout,undefined);
  assert.deepEqual(repair.candidate.pages[4].items,plan.pages[4].items);
  assert.equal(repairCheck(inspection,{...inspection,findings:[]}),"keep");
  assert.equal(repairCheck(inspection,{...inspection,package:{},findings:[]}),"rollback");
  assert.equal(repairCheck(inspection,{...inspection,findings:[{slide:3,shape:"pa:title",kind:"text-overflow"}]}),"rollback");
});
