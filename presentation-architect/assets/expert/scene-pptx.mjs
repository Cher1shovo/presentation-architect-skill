import {sceneText} from "./shared-scenes.mjs";

const inch = number=>number/120;
const box = ([x,y,w,h])=>({x:inch(x),y:inch(y),w:inch(w),h:inch(h)});
const palette = {
  ink:{bg:"111A22",text:"F7F3E8",muted:"C2D0CF",signal:"D7F88C"},
  ivory:{bg:"F2F0E7",text:"17212C",muted:"405157",signal:"276456"}
};

function mark(slide,deck,shape) {
  const transparency=(1-(shape.alpha ?? 1))*100;
  const stroke={color:shape.color??shape.fill??"FFFFFF",
    width:(shape.width??2)*.6,transparency:shape.color ? transparency : 100,
    ...(shape.dash ? {dashType:"dash"} : {})};
  const objectName="!!scene-"+shape.id;
  if (shape.kind==="line") {
    const [ax,ay]=shape.from,[bx,by]=shape.to;
    slide.addShape(deck.ShapeType.line,{
      ...box([Math.min(ax,bx),Math.min(ay,by),Math.abs(bx-ax),Math.abs(by-ay)]),
      flipV:(bx-ax)*(by-ay)<0,line:stroke,objectName
    });
  } else {
    const type=shape.kind==="ellipse" ? deck.ShapeType.ellipse : deck.ShapeType.rect;
    slide.addShape(type,{...box(shape.box),line:stroke,objectName,
      fill:{color:shape.fill??"000000",transparency:shape.fill ? transparency : 100}});
  }
}

export function renderScene(slide,deck,page,plan,files) {
  const scene=page.scene;
  const tone=palette[scene.palette];
  slide.background={color:tone.bg};
  const image=scene.image;
  if (image) {
    const [fx,fy,fw,fh]=image.frame;
    const [ix,iy,iw,ih]=image.placement;
    slide.addImage({path:files[image.asset],x:inch(fx),y:inch(fy),w:inch(iw),h:inch(ih),
      sizing:{type:"crop",x:inch(fx-ix),y:inch(fy-iy),w:inch(fw),h:inch(fh)},
      objectName:"!!scene-image-"+image.asset,altText:plan.media[image.asset].alt});
  }
  for (const shape of scene.marks) mark(slide,deck,shape);
  if (scene.anchor) {
    const {id,at,size,color,alpha}=scene.anchor;
    const [x,y,width,height]=image.placement;
    mark(slide,deck,{id:"anchor-"+id,kind:"ellipse",
      box:[x+width*at[0]-size/2,y+height*at[1]-size/2,size,size],color,width:3,alpha});
  }
  for (const item of sceneText(page)) {
    const {role,size,text}=item;
    slide.addText(text,{...box(item.box),fontFace:"Microsoft YaHei",margin:0,valign:"top",
      fontSize:size*.6,bold:["title","series","signal"].includes(role),
      color:item.color??(role==="title"?tone.text:["series","signal"].includes(role)?tone.signal:tone.muted),
      objectName:"pa:"+item.id,breakLine:false});
  }
}
