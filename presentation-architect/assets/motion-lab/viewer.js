(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const data = JSON.parse($("data").textContent);
  const gallery = data.mode === "gallery";
  const lab = data.mode !== "deck";
  const viewer = $("viewer");
  const screen = $("screen");
  const stage = $("stage");
  const full = $("full");
  const comparison = lab && data.variants;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = n => Math.max(0,Math.min(1,n));
  const lerp = (a,b,t) => a+(b-a)*t;
  const cubic = t => t < 0.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
  const easeOut = t => 1-Math.pow(1-t,3);
  const span = (p,a,b) => clamp((p-a)/(b-a));
  const mixBox = (a,b,t) => a.map((value,i) => lerp(value,b[i],t));
  const padded = n => String(n).padStart(2,"0");
  const setText = (node,text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  const layer = (className,parent = stage) => {
    const node = document.createElement("div");
    node.className = className;
    parent.append(node);
    return node;
  };
  const box = (el,coords) => {
    const [x,y,w,h] = coords;
    Object.assign(el.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`});
  };

  function makePicture(parent) {
    const frame = layer("media",parent);
    const img = document.createElement("img");
    img.draggable = false;
    frame.append(img);
    const shade = layer("shade",frame);
    const pin = layer("pin",frame);
    return {frame,img,shade,pin};
  }

  function picture(view, slide, shot = slide.shot, marker = slide.marker, anchor = slide.anchor) {
    view.frame.hidden = !slide.media;
    if (!slide.media) return;
    if (view.asset !== slide.media) {
      view.img.src = data.media[slide.media];
      view.asset = slide.media;
    }
    const alt = slide.alt || "";
    if (view.img.alt !== alt) view.img.alt = alt;
    box(view.frame,shot.frame);
    const [fx,fy] = shot.frame;
    const [ix,iy,iw,ih] = shot.image;
    box(view.img,[ix-fx,iy-fy,iw,ih]);
    view.shade.style.setProperty("--shade",shot.shade);
    view.pin.hidden = !marker;
    view.pin.classList.toggle("scene-anchor",Boolean(anchor));
    view.pin.dataset.anchor = anchor?.id ?? "";
    view.pin.style.width = anchor ? `${anchor.size}px` : "";
    view.pin.style.height = anchor ? `${anchor.size}px` : "";
    view.pin.style.borderColor = anchor ? `#${anchor.color}` : "";
    view.pin.style.opacity = anchor?.alpha ?? "";
    if (marker) {
      view.pin.style.left = `${ix+marker[0]*iw-fx}px`;
      view.pin.style.top = `${iy+marker[1]*ih-fy}px`;
    }
  }

  const bridge = layer("bridge");
  const sharedPicture = makePicture(bridge);
  const movingDiagram = makeDiagram(bridge);
  const outgoing = makeScene();
  const incoming = makeScene();
  const curtain = layer("curtain");
  const signature = createSignatureEffects(stage);
  const galleryButtons = Array.from($("gallery-effects").querySelectorAll("button"));
  const galleryCues = new Map([
    ["aperture",{effect:"aperture",ms:1160,color:"#e8d6ff",anchor:[.67,.46]}],
    ["prism",{effect:"prism",ms:1120,color:"#cfb7ff"}],
    ["slit",{effect:"slit",ms:960,color:"#ffe4d6",anchor:[.5,.53]}]
  ]);
  function makeScene() {
    const node = layer("scene");
    return {node,media:makePicture(node),diagram:makeDiagram(node),copy:layer("copy",node),slide:null,heading:null};
  }
  function makeDiagram(parent) {
    return {node:layer("diagram",parent),marks:new Map()};
  }

  function drawDiagram(diagram,shapes=[]) {
    const visible=new Set();
    for (const [order,mark] of shapes.entries()) {
      let node=diagram.marks.get(mark.id);
      if (!node) {
        node=layer("diagram-mark",diagram.node);
        node.dataset.object=mark.id;
        diagram.marks.set(mark.id,node);
      }
      node.hidden=false;
      visible.add(mark.id);
      node.style.zIndex=order;
      node.style.opacity=mark.alpha??1;
      node.style.background=mark.fill ? "#"+mark.fill : "transparent";
      node.style.borderRadius=mark.kind==="ellipse" ? "50%" : "0";
      const line=mark.color ? `${mark.width??2}px ${mark.dash?"dashed":"solid"} #${mark.color}` : "0";
      if (mark.kind==="line") {
        const [x,y]=mark.from;
        const dx=mark.to[0]-x,dy=mark.to[1]-y;
        box(node,[x,y,Math.hypot(dx,dy),0]);
        node.style.border="0";
        node.style.borderTop=line;
        node.style.transform=`rotate(${Math.atan2(dy,dx)}rad)`;
      } else {
        box(node,mark.box);
        node.style.border=line;
        node.style.transform="";
      }
    }
    for (const [id,node] of diagram.marks) if (!visible.has(id)) node.hidden=true;
  }

  function diagramBetween(from=[],to=[],position,swap) {
    const target=new Map(to.map(mark=>[mark.id,mark]));
    const marks=from.map(mark=>{
      const end=target.get(mark.id);
      if (!end || end.kind!==mark.kind) return {...mark,alpha:(mark.alpha??1)*(1-swap)};
      target.delete(mark.id);
      const base=swap>.5 ? end : mark;
      return {...base,alpha:lerp(mark.alpha??1,end.alpha??1,swap),
        ...(mark.kind==="line"
          ? {from:mixBox(mark.from,end.from,position),to:mixBox(mark.to,end.to,position)}
          : {box:mixBox(mark.box,end.box,position)})};
    });
    return [...marks,...Array.from(target.values(),mark=>({...mark,alpha:(mark.alpha??1)*swap}))];
  }

  function populate(view,slide) {
    if (view.slide === slide) return;
    view.slide = slide;
    view.node.dataset.theme = slide.theme;
    view.copy.replaceChildren();
    for (const [role,text,x,y,width,size,style] of slide.text) {
      const node = document.createElement(role === "title" ? "h2" : "div");
      node.className = `line ${role}`;
      node.textContent = text;
      Object.assign(node.style,{left:`${x}px`,top:`${y}px`,width:`${width}px`});
      node.style.setProperty("--size",`${size}px`);
      if (style) {
        node.dataset.object=style.id;
        node.style.height=`${style.height}px`;
        if (style.color) node.style.color="#"+style.color;
      }
      view.copy.append(node);
    }
    view.heading = view.copy.querySelector(".title");
    picture(view.media,slide);
    drawDiagram(view.diagram,slide.marks);
  }

  function resetScene(view) {
    view.node.hidden = false;
    view.node.style.cssText = "";
    view.copy.style.cssText = "";
    view.diagram.node.hidden=false;
    if (view.heading) view.heading.style.opacity = "";
  }

  const firstSlide = lab ? data.compare[0] : data.startAt ?? 0;
  const state = {
    index:firstSlide, progress:0, from:firstSlide,
    to:lab ? data.compare[1] : firstSlide, variant:gallery ? "aperture" : data.recommended ?? "A",
    busy:false, raf:0, serial:0
  };
  let liveCue = {effect:"fade",ms:0};
  let lastAnnouncement = "";
  const label = slide => slide.text.find(row => row[0] === "title")?.[1].replaceAll("\n"," ") || slide.id;
  const landings = comparison ? Object.fromEntries(Object.entries(data.variants).map(([id,item])=>{
    const slide = data.slides[data.compare[1]];
    return [id,item.shot ? {...slide,shot:item.shot} : slide];
  })) : {};

  function currentCue() {
    if (!lab) return liveCue;
    if (gallery) return galleryCues.get(state.variant);
    if (comparison) return data.variants[state.variant].cue;
    if (state.variant === "B") return {effect:"curtain",ms:980,color:data.curtainColor ?? "#915334"};
    if (state.variant === "baseline") return {effect:"push",ms:1150,initial:true};
    return {effect:"push",ms:1150};
  }

  function paint(progress) {
    const p = state.progress = clamp(progress);
    const a = data.slides[state.from], b = landings[state.variant] ?? data.slides[state.to];
    const cue = currentCue();
    const elapsed = p*cue.ms;
    const travel = cue.travelMs ? clamp(elapsed/cue.travelMs) : p;
    populate(outgoing,a);
    populate(incoming,b);
    resetScene(outgoing);
    resetScene(incoming);
    outgoing.media.frame.hidden = !a.media;
    incoming.media.frame.hidden = !b.media;
    bridge.hidden = true;
    curtain.hidden = true;
    signature.reset();
    if (p === 0 || state.from === state.to) incoming.node.hidden = true;
    else if (p === 1) outgoing.node.hidden = true;
    else if (cue.effect === "push" || cue.effect === "tracking") {
      const tracked = cue.effect === "tracking";
      const t = cue.initial ? travel : cubic(travel);
      bridge.hidden = false;
      const shot = {
        frame:mixBox(a.shot.frame,b.shot.frame,t),
        image:mixBox(a.shot.image,b.shot.image,t),
        shade:lerp(a.shot.shade,b.shot.shade,cue.initial?travel:span(travel,.26,.79))
      };
      const marker = a.marker && b.marker ? mixBox(a.marker,b.marker,t) : null;
      const anchor = a.anchor && b.anchor ? {
        ...(travel>.52 ? b.anchor : a.anchor),
        size:lerp(a.anchor.size,b.anchor.size,t),
        alpha:lerp(a.anchor.alpha??1,b.anchor.alpha??1,t)
      } : a.anchor;
      picture(sharedPicture,a,shot,marker,anchor);
      bridge.dataset.theme=a.theme;
      if (a.marks || b.marks) {
        drawDiagram(movingDiagram,diagramBetween(a.marks,b.marks,t,easeOut(span(travel,.24,.88))));
        outgoing.diagram.node.hidden=incoming.diagram.node.hidden=true;
      } else if (movingDiagram.marks.size) {
        drawDiagram(movingDiagram);
      }
      outgoing.node.style.background = incoming.node.style.background = "transparent";
      outgoing.media.frame.hidden = incoming.media.frame.hidden = true;
      const leave = cue.initial ? travel : easeOut(span(travel,0,tracked ? .20 : .28));
      const enter = cue.initial ? travel : easeOut(span(travel,.68,1));
      outgoing.copy.style.opacity = 1-leave;
      incoming.copy.style.opacity = enter;
      if (!cue.initial) incoming.copy.style.transform = `translateY(${14*(1-enter)}px)`;
      if (tracked && travel > .08 && travel < .89) {
        const frames = [.065,.135].map(offset=>mixBox(a.shot.frame,b.shot.frame,cubic(clamp(travel+offset))));
        signature.trace(frames,travel);
      }
    } else if (cue.effect === "curtain") {
      const backwards = !lab && state.from > state.to;
      const travel = cubic(p);
      const edgeTop = backwards ? lerp(-190,1600,travel) : lerp(1600,-190,travel);
      const edgeBottom = edgeTop+190;
      incoming.node.style.clipPath = backwards ?
        `polygon(0 0,${edgeTop}px 0,${edgeBottom}px 100%,0 100%)` :
        `polygon(${edgeTop}px 0,100% 0,100% 100%,${edgeBottom}px 100%)`;
      curtain.hidden = false;
      curtain.style.setProperty("--color",cue.color || "#915334");
      curtain.style.transform = `translateX(${edgeTop+95}px) skewX(11.92deg)`;
      curtain.style.opacity = Math.sin(p*Math.PI);
    } else if (galleryCues.has(cue.effect) || cue.effect === "lanes") {
      signature.render(cue,travel,incoming.node,!lab && state.from > state.to);
      if (cue.effect==="aperture" && b.marks) {
        outgoing.copy.style.opacity = 1-easeOut(span(travel,0,.20));
      }
      if (cue.effect === "lanes" || (cue.effect==="aperture" && b.marks)) {
        incoming.copy.style.opacity = easeOut(span(travel,.68,1));
      }
    } else {
      incoming.node.style.opacity = cubic(travel);
    }
    if (p < 1 && cue.travelMs && incoming.heading) {
      incoming.heading.style.opacity = clamp((elapsed-cue.travelMs-cue.titleDelayMs)/cue.titleFadeMs);
    }
    stage.dataset.progress = p.toFixed(3);
    stage.dataset.slide = String(p===1 ? state.to : state.from);
    stage.dataset.busy = String(state.busy);
    if (lab) {
      $("progress").value = Math.round(p*1000);
      const time=$("time");
      const percent=`${Math.round(p*100)}%`;
      if (time.value!==percent) time.value=percent;
      setText($("play"),state.busy ? "暂停" : "播放");
    }
    setText($("count"),lab ? `${padded(state.from+1)} → ${padded(state.to+1)}` :
      `${padded(state.index+1)} / ${padded(data.slides.length)}`);
    const back=$("back"),next=$("next");
    const disableBack=!lab && (state.busy || state.index===0);
    const disableNext=!lab && (state.busy || state.index===data.slides.length-1);
    if (back.disabled!==disableBack) back.disabled=disableBack;
    if (next.disabled!==disableNext) next.disabled=disableNext;
    if (!state.busy && (p===0 || p===1)) {
      const slide = p===1 ? b : a;
      const support = slide.text.filter(row=>["body","signal","column"].includes(row[0]))
        .map(row=>row[1].replaceAll("\n","。"));
      const announcement = [label(slide),slide.alt,...support].filter(Boolean).join("。");
      if (announcement !== lastAnnouncement) {
        $("notice").textContent = announcement;
        lastAnnouncement = announcement;
      }
    }
  }

  function stop() {
    state.serial++;
    cancelAnimationFrame(state.raf);
    state.busy = false;
  }

  function animate(target, callback = () => {}) {
    stop();
    const start = state.progress;
    const ms = reduced.matches ? 0 : currentCue().ms*Math.abs(target-start);
    if (!ms) {
      callback();
      paint(target);
      return;
    }
    const token = state.serial;
    const startTime = performance.now();
    state.busy = true;
    paint(start);
    const tick = now => {
      if (token !== state.serial) return;
      const elapsed = clamp((now-startTime)/ms);
      if (elapsed === 1) {
        state.busy = false;
        callback();
      }
      paint(lerp(start,target,elapsed));
      if (elapsed < 1) state.raf = requestAnimationFrame(tick);
    };
    state.raf = requestAnimationFrame(tick);
  }

  function advance(direction) {
    if (state.busy) return;
    if (lab) {
      animate(direction > 0 ? 1 : 0);
      return;
    }
    const target = state.index+direction;
    if (!data.slides[target]) return;
    state.from = state.index;
    state.to = target;
    const forwardCue = data.sequence[Math.min(state.from,state.to)];
    liveCue = direction < 0 && forwardCue.travelMs
      ? {effect:forwardCue.effect,ms:forwardCue.travelMs}
      : forwardCue;
    paint(0);
    animate(1,() => {state.index = target;});
  }

  function replay() {stop(); paint(0); animate(1);}
  function select(variant) {
    if (!lab || (gallery ? !galleryCues.has(variant) :
      !["A","B",...(comparison?[]:["baseline"])].includes(variant))) return;
    stop();
    state.variant = variant;
    for (const [btn,key] of [["variant-a","A"],["variant-b","B"],["baseline","baseline"]]) {
      $(btn).setAttribute("aria-pressed", String(key===variant));
    }
    for (const button of galleryButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.effect===variant));
    }
    paint(0);
  }
  function seek(n) {if(lab && Number.isFinite(n)){stop(); paint(n);}}
  function toggle() {
    if (!lab) return;
    if (state.busy) {stop(); paint(state.progress);}
    else if (state.progress === 1) replay();
    else animate(1);
  }

  $("name").textContent = data.title;
  $("mode").textContent = gallery ? "内置转场试播" : lab ? data.labLabel ?? "A/B 转场试播" : "连续放映";
  document.title = `${data.title} · ${$("mode").textContent}`;
  for (const id of ["variants","scrubber","play","replay"]) $(id).hidden = !lab;
  $("variants").hidden = !lab || gallery;
  if (comparison) {
    $("baseline").hidden = true;
    for (const [button,key] of [["variant-a","A"],["variant-b","B"]]) {
      $(button).querySelector("span").textContent = data.variants[key].label;
      $(button).setAttribute("aria-pressed",String(key===state.variant));
    }
  }
  $("gallery-effects").hidden = !gallery;
  for (const button of galleryButtons) button.onclick = () => select(button.dataset.effect);
  $("variant-a").onclick = () => select("A");
  $("variant-b").onclick = () => select("B");
  $("baseline").onclick = () => select("baseline");
  $("replay").onclick = replay;
  $("play").onclick = toggle;
  $("back").onclick = () => advance(-1);
  $("next").onclick = () => advance(1);
  $("progress").oninput = event => seek(Number(event.target.value)/1000);
  const audience = () => viewer.hasAttribute("data-audience");
  function setAudience(active) {
    viewer.toggleAttribute("data-audience",active);
    full.textContent = active ? "退出放映" : "开始放映";
    full.setAttribute("aria-label",full.textContent);
    (active ? screen : full).focus({preventScroll:true});
  }
  async function toggleFull() {
    try {
      if (audience() || document.fullscreenElement===viewer) {
        if (audience()) setAudience(false);
        if (document.fullscreenElement===viewer) await document.exitFullscreen();
      } else {
        if (!lab) setAudience(true);
        await viewer.requestFullscreen();
      }
    } catch {
      if (lab) $("notice").textContent = "当前窗口无法进入全屏，请使用浏览器全屏。";
    }
  }
  if (!lab) {
    full.textContent = "开始放映";
    full.setAttribute("aria-label",full.textContent);
    document.addEventListener("fullscreenchange",()=>{
      if (document.fullscreenElement!==viewer && audience()) setAudience(false);
    });
    screen.addEventListener("click",()=>{if (audience()) advance(1);});
  }
  full.onclick = toggleFull;
  document.addEventListener("keydown", event => {
    if (event.target.tagName === "INPUT" || (event.target.tagName === "BUTTON" && event.key === " ") ||
      event.altKey || event.ctrlKey || event.metaKey) return;
    const actions = {ArrowRight:()=>advance(1),ArrowLeft:()=>advance(-1),
      PageDown:()=>advance(1),PageUp:()=>advance(-1)," ":lab?toggle:()=>advance(1)};
    if (lab) {actions.a=()=>select("A");actions.b=()=>select("B");actions.r=replay;}
    else {
      actions.f=actions.F=toggleFull;
      if (audience()) actions.Escape=toggleFull;
    }
    if (actions[event.key]) {
      event.preventDefault();
      if (!event.repeat) actions[event.key]();
    }
  });
  new ResizeObserver(() => {stage.style.transform = `scale(${screen.clientWidth/1600})`;}).observe(screen);
  for (const source of Object.values(data.media)) {const preload = new Image(); preload.src = source;}
  paint(0);
  window.presentationArchitect = Object.freeze({seek,select,replay,advance,
    state:()=>({index:state.index,from:state.from,to:state.to,progress:state.progress,
      variant:state.variant,busy:state.busy})});
})();
