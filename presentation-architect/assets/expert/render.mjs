import {createRequire} from "node:module";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {mkdirSync,writeFileSync} from "node:fs";
import {loadPlan,decisionSummary} from "./storyboard.mjs";
import {summaryMode} from "./summary-layout.mjs";
import {quartet,costco} from "./data.mjs";
import {sceneAssets} from "./shared-scenes.mjs";
import {renderScene} from "./scene-pptx.mjs";

const here=dirname(fileURLToPath(import.meta.url));
let Pptx;
try { Pptx=createRequire(import.meta.url)("pptxgenjs"); }
catch(error) {
  if(error.code!=="MODULE_NOT_FOUND") throw error;
  Pptx=createRequire(resolve(here,"../demo/package.json"))("pptxgenjs");
}
const asset = name => {
  const direct = resolve(here,"../motion-lab/media",name);
  return direct;
};
const themes = {
  launch:{paper:"F3EDDE",ink:"262820",muted:"5B5547",accent:"85402A",dark:"1A1D17",light:"F5F1E7",signal:"E3F094"},
  research:{paper:"F8F7F1",ink:"252346",muted:"5C5C72",accent:"463A9C",dark:"29284C",light:"F9F8EE",signal:"CECBFF"},
  business:{paper:"F5F3E8",ink:"202C25",muted:"475950",accent:"216650",dark:"17352B",light:"F8F4E5",signal:"CBE091"}
};

function writer(deck,plan,files) {
  const c=themes[plan.brief.kind];
  const ink=()=>c.ink;
  const T=(s,key,value,x,y,w,h,options={})=>s.addText(value,{
    x,y,w,h,fontFace:"Microsoft YaHei",fontSize:16,color:ink(),margin:0,
    valign:"top",objectName:`pa:${key}`,...options
  });
  const rule=(s,x,y,w,color="C9C9BB")=>s.addShape(deck.ShapeType.line,{
    x,y,w,h:0,line:{color,width:.65}
  });
  const rect=(s,x,y,w,h,fill,options={})=>s.addShape(deck.ShapeType.rect,{
    x,y,w,h,fill:{color:fill},line:{transparency:100},...options
  });
  const branding=(s,p,i,dark=false)=>{
    const color=dark ? c.signal:c.accent;
    T(s,"role",`${String(i+1).padStart(2,"0")}   /   ${p.role}`,.76,.43,6,.22,{fontSize:10.5,bold:true,color});
  };
  const footer=(s,i,dark=false)=>{
    rule(s,.76,7.04,11.81,dark?"5A5C4E":"C9C9BB");
    T(s,"series",plan.title,.76,7.12,9,.23,{fontSize:9,color:dark?"D1D3C5":c.muted});
    T(s,"page",`${String(i+1).padStart(2,"0")} / ${String(plan.pages.length).padStart(2,"0")}`,11.28,7.12,1.27,.23,
      {fontSize:9,align:"right",color:dark?"D1D3C5":c.muted});
  };
  const title=(s,p)=>T(s,"title",p.title,.76,.87,11.8,.65,{
    fontSize:p.emphasis==="headline" ? 39 : 32,bold:true
  });
  const subtitle=(s,p)=>T(s,"subtitle",p.subtitle,.78,1.65,11.75,.44,{fontSize:14,color:c.muted});

  function photo(s,frame,img,pin=false) {
    const [x,y,w,h]=frame,[ix,iy,iw,ih]=img;
    s.addImage({path:asset("intersection.jpg"),x,y,w:iw,h:ih,
      sizing:{type:"crop",x:x-ix,y:y-iy,w,h},objectName:"!!RainStreet",
      altText:"雨夜路口俯视概念插画，送货车与横穿者出现在斑马线附近"});
    if(pin) {
      s.addShape(deck.ShapeType.ellipse,{
        x:ix+iw*.776-.21,y:iy+ih*.406-.21,w:.42,h:.42,objectName:"!!RiskAnchor",
        fill:{color:c.signal,transparency:100},line:{color:c.signal,width:1.45}
      });
    }
  }
  function cover(s,p,i) {
    s.background={color:c.dark};
    const launch=plan.brief.kind==="launch", business=plan.brief.kind==="business";
    if(launch) photo(s,[6.89,0,6.44,7.5],[6.71,-1.26,6.62,9.93]);
    else if(business) {
      rect(s,9.03,0,4.30,7.5,"D5E09A");
      T(s,"edition","25",9.09,1.88,4.12,2.8,{fontFace:"Aptos Display",fontSize:155,bold:true,color:c.dark,align:"center"});
      T(s,"year","FISCAL YEAR",9.52,5.48,3.24,.33,{fontFace:"Aptos",fontSize:15,bold:true,align:"center"});
    } else {
      for(let i=0;i<4;i++){
        const x=7.43+(i%2)*2.58,y=2.0+Math.floor(i/2)*1.63;
        rule(s,x,y+1.15,2.04,"706E99");
        const [xv,yv]=quartet[i];
        xv.forEach((n,k)=>s.addShape(deck.ShapeType.ellipse,{
          x:x+(n/20)*2.0,y:y+1.06-(yv[k]/14)*1.05,w:.07,h:.07,
          fill:{color:i===2?"F2B491":"CECBFF"},line:{transparency:100}
        }));
      }
    }
    T(s,"tag",p.tag,.77,.67,8,.3,{fontFace:"Aptos",fontSize:12,bold:true,color:c.signal});
    T(s,"cover-title",p.title,.72,1.9,launch?5.75:8.15,2.4,{fontSize:business?44:56,bold:true,color:c.light,breakLine:false});
    T(s,"cover-subtitle",p.subtitle,.77,5.46,launch?5.60:7.65,.53,{fontSize:18,color:"DADBCB"});
    if(!launch) footer(s,i,true);
  }
  function diagram(s,p,i) {
    branding(s,p,i);
    T(s,"title",p.title,.75,1.96,5.12,1.92,{fontSize:40,bold:true});
    T(s,"subtitle",p.subtitle,.78,4.24,4.43,1.0,{fontSize:16,color:c.muted});
    const x=5.64,y=1.22,w=6.86,h=5.23;
    rect(s,x,y,w,h,"E2DBCD");
    rect(s,x,y+1.76,w,1.46,"C2C7BD");
    rect(s,x+3.49,y,1.55,h,"C2C7BD");
    [[.9,2.34,.68,.37,"35443E"],[2.62,2.16,.98,.49,"66554A"]].forEach(([a,b,f,g,d])=>
      rect(s,x+a,y+b,f,g,d,{radius:.06}));
    s.addShape(deck.ShapeType.line,{x:x+1.59,y:y+2.46,w:1.04,h:0,line:{color:c.accent,dashType:"dash",width:1.8}});
    s.addShape(deck.ShapeType.ellipse,{x:x+3.95,y:y+1.48,w:.33,h:.33,
      fill:{color:"F4E8CF"},line:{color:"943B29",width:2}});
    T(s,"walker","横穿者",x+4.40,y+1.4,1.5,.29,{fontSize:13,bold:true,color:c.accent});
    T(s,"van","送货车",x+2.57,y+2.91,1.0,.28,{fontSize:12,bold:true});
    T(s,"vehicle","来车",x+.89,y+2.91,1.0,.28,{fontSize:12,bold:true});
    T(s,"diagram-caption","视线在送货车处被遮住",x+.34,y+4.65,5.9,.36,{fontSize:14,bold:true,color:c.accent});
    footer(s,i);
  }
  function fullPhoto(s,p,i) {
    s.background={color:c.dark};
    if(p.full){
      const zoom=p.motion?.zoom ?? 1;
      const width=13.333,height=20;
      photo(s,[0,0,13.333,7.5],[
        width*.776*(1-zoom),-4.36+height*.406*(1-zoom),width*zoom,height*zoom
      ],true);
      rect(s,0,0,13.333,7.5,"161712",{fill:{color:"161712",transparency:65}});
    } else photo(s,[6.45,1.1,6.08,5.21],[6.45,-.81,6.08,9.12],true);
    branding(s,p,i,true);
    T(s,"title",p.title,.73,p.full?3.06:1.98,p.full?7.32:5.4,2.1,{fontSize:54,bold:true,color:c.light});
    T(s,"subtitle",p.subtitle,.79,p.full?6.01:4.88,p.full?7.3:5.03,.91,
      {fontSize:p.full?20:15,color:p.full?c.signal:"DADBCB",bold:!!p.full});
    if(!p.full) footer(s,i,true);
  }
  function metrics(s,p,i) {
    branding(s,p,i);title(s,p);subtitle(s,p);
    const width=11.81/p.metrics.length;
    p.metrics.forEach(([v,label],idx)=>{
      const x=.76+idx*width;
      rule(s,x,2.94,width-.32);
      T(s,`number-${idx}`,v,x,3.23,width-.3,1.05,{fontFace:"Aptos Display",fontSize:47,bold:true,color:c.accent});
      T(s,`label-${idx}`,label,x+.02,4.42,width-.34,.67,{fontSize:15,bold:true});
    });
    footer(s,i);
  }
  function summary(s,p,i) {
    branding(s,p,i);title(s,p);subtitle(s,p);
    const width=11.81/p.items.length;
    const colFont=26;
    const mode=p.summaryLayout ?? summaryMode(p.items,width-.29,colFont);
    p.items.forEach(([head,body],idx)=>{
      if(mode==="rows"){
        const y=2.56+idx*(p.items.length===4?.94:1.22);
        rule(s,.76,y,11.81);
        T(s,`item-${idx}`,head,.77,y+.18,5.45,.68,{fontSize:20,bold:true,color:c.accent});
        T(s,`body-${idx}`,body,6.10,y+.20,6.42,.55,{fontSize:14,color:c.muted});
      }else{
        const x=.76+idx*width;
        rule(s,x,2.93,width-.29);
        T(s,`item-${idx}`,head,x,3.24,width-.29,.44,{fontSize:colFont,bold:true,color:c.accent});
        T(s,`body-${idx}`,body,x,3.96,width-.29,1.03,{fontSize:15,color:c.muted});
      }
    });
    footer(s,i);
  }
  function scatter(s,p,i){
    branding(s,p,i);title(s,p);
    T(s,"axes","四图使用相同坐标范围 · 横轴 x / 纵轴 y",.79,1.61,11.7,.31,{fontSize:13,color:c.muted});
    quartet.forEach(([xVals,yVals],n)=>{
      const x=.76+(n%2)*3.28,y=2.02+Math.floor(n/2)*2.27;
      T(s,`panel-${n}`,["I","II","III","IV"][n],x,y,2.99,.27,{fontFace:"Aptos",fontSize:14,bold:true,color:c.accent});
      s.addChart(deck.ChartType.scatter,[{name:"x",values:xVals},{name:"y",values:yVals}],{
        x,y:y+.27,w:3.03,h:1.89,showLegend:false,showTitle:false,
        lineSize:0,lineDataSymbol:"circle",lineDataSymbolSize:4,
        chartColors:[c.accent],showCatName:false,showValAxis:true,showCatAxis:true,
        valAxisMinVal:2,valAxisMaxVal:14,valAxisMajorUnit:4,
        catAxisMinVal:2,catAxisMaxVal:20,catAxisMajorUnit:6,
        catAxisLabelFontSize:9,valAxisLabelFontSize:9,
        showCatAxisTitle:false,showValAxisTitle:false,
        valGridLine:{color:"E2E0D7",width:.4}
      });
    });
    rule(s,7.73,2.12,4.79);
    T(s,"prompt","先观察",7.74,2.39,4.77,.66,{fontSize:29,bold:true,color:c.accent});
    T(s,"question","哪组有孤立点？\n哪组明显偏离直线？",7.75,3.30,4.76,1.1,{fontSize:19,color:c.muted});
    T(s,"cue","放映时单击查看诊断",7.76,4.72,4.79,.35,{fontSize:14,bold:true,color:c.accent});
    T(s,"reveal",p.reveal,7.76,5.34,4.82,.97,{fontSize:16,bold:true});
    footer(s,i);
  }
  function business(s,p,i){
    branding(s,p,i);title(s,p);subtitle(s,p);
    s.addChart(deck.ChartType.bar,[{name:"总收入",labels:costco.years,values:costco.revenue.map(v=>v/1000)}],{
      x:.76,y:2.22,w:7.35,h:4.34,barDir:"col",grouping:"clustered",catAxisLabelFontSize:12,
      valAxisLabelFontSize:10,valAxisMinVal:0,valAxisMaxVal:320,valAxisMajorUnit:80,
      chartColors:[c.accent],showValue:true,dataLabelPosition:"outEnd",dataLabelFormatCode:"0.0",
      dataLabelFormatCodeSourceLinked:false,dataLabelColor:c.ink,dataLabelFormat:"0.0",dataLabelFontSize:13,
      showLegend:false,showCatAxisTitle:false,showValAxisTitle:false,valGridLine:{color:"DADACC",width:.5}
    });
    rule(s,8.55,2.87,3.95);
    const emphasize=p.emphasis==="number";
    T(s,"scale","275.2",8.56,emphasize?3.03:3.16,4.02,emphasize?1.20:.99,{
      fontFace:"Aptos Display",fontSize:emphasize?69:51,bold:true,color:c.accent
    });
    T(s,"scope","十亿美元 · FY2025",8.58,4.31,3.97,.41,{fontSize:15,bold:true});
    T(s,"delta","FY2024 为 254.5 十亿美元。",8.58,5.02,3.94,.81,{fontSize:14,color:c.muted});
    footer(s,i);
  }
  const renderers={cover,diagram,photo:fullPhoto,metrics,summary,scatter,business,
    scene:(s,p)=>renderScene(s,deck,p,plan,files)};
  return (p,i)=>{
    const s=deck.addSlide();
    s.background={color:c.paper};
    renderers[p.layout](s,p,i);
    const refs=p.sources.map(key=>{
      const {title,url,origin}=plan.sources[key];
      return `${title} · ${url ?? origin}`;
    });
    s.addNotes(p.speaker
      ? [p.speaker,...refs].join("\n\n")
      : [`观众应理解：${p.takeaway}`,`设计理由：${p.rationale}`,...refs,
        ...(plan.brief.kind==="launch"?["路口影像是生成式概念插画；流程为示意，不是路测。"]:[])].join("\n"));
  };
}

const [planFile,output]=process.argv.slice(2);
if(!planFile||!output) throw Error("Usage: node render.mjs brief.json output-directory");
const plan=loadPlan(resolve(planFile));
mkdirSync(output,{recursive:true});
const deck=new Pptx();
deck.layout="LAYOUT_WIDE";
deck.title=plan.title;
deck.author="Presentation Architect";
plan.pages.forEach(writer(deck,plan,sceneAssets(plan,resolve(planFile))));
writeFileSync(resolve(output,"decision.json"),JSON.stringify(decisionSummary(plan),null,2));
await deck.writeFile({fileName:resolve(output,"draft.pptx"),compression:true});
console.log(`${plan.brief.kind}: ${plan.pages.length} editable slides written`);
