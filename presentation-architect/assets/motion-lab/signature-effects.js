// Original, scrub-friendly geometry. Each effect reveals the actual incoming slide.
const createSignatureEffects = stage => {
  const svgNS = "http://www.w3.org/2000/svg";
  const width = 1600;
  const height = 900;
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  const set = (node, attrs) => {
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  };
  const svg = (tag, parent, attrs = {}) => {
    const node = document.createElementNS(svgNS, tag);
    set(node, attrs);
    parent.append(node);
    return node;
  };
  const top = svg("svg", stage, {class:"signature-overlay", viewBox:"0 0 1600 900", "aria-hidden":"true"});
  const defs = svg("defs", top);
  const clip = svg("clipPath", defs, {id:"signature-prism-mask", clipPathUnits:"userSpaceOnUse"});
  const laneClip = svg("clipPath", defs, {id:"signature-lanes-mask", clipPathUnits:"userSpaceOnUse"});
  const prism = svg("g", top);
  const slit = svg("g", top);
  const aperture = svg("g", top);
  const tracking = svg("g", top);
  const lanes = svg("g", top);
  const corners = [svg("path",tracking,{fill:"none"}),svg("path",tracking,{fill:"none"})];
  const stripes = [[0,294,.17],[294,336,0],[630,270,.30]].map(([y,h,delay])=>({
    y,h,delay,mask:svg("rect",laneClip,{}),edge:svg("line",lanes,{})
  }));
  const pulse = svg("circle", aperture, {fill:"none"});
  const core = svg("circle", aperture, {fill:"none"});
  const slitLines = Array.from({length:2}, () => ({
    wash:svg("line",slit,{}), edge:svg("line",slit,{})
  }));
  const panes = Array.from({length:6}, () => ({
    rect:svg("rect",clip,{}),
    tint:svg("rect",prism,{}),
    edge:svg("line",prism,{})
  }));
  function reset() {
    top.classList.add("fx-hidden");
  }
  function show(group) {
    top.classList.remove("fx-hidden");
    for (const item of [aperture, prism, slit, tracking, lanes]) item.style.display = item === group ? "" : "none";
  }
  function trace(frames,p) {
    show(tracking);
    const envelope = ease(clamp(p/.22))*ease(clamp((.9-p)/.27));
    corners.forEach((path,index)=>{
      const [x,y,w,h] = frames[index];
      const r=x+w,b=y+h,c=28;
      set(path,{
        d:`M ${x} ${y+c} V ${y} h ${c} M ${r-c} ${y} H ${r} v ${c} M ${r} ${b-c} V ${b} h ${-c} M ${x+c} ${b} H ${x} v ${-c}`,
        stroke:"#dceea2","stroke-opacity":envelope*(index ? .30 : .62),"stroke-width":2
      });
    });
  }
  function revealLanes(cue,p,incoming,backwards) {
    show(lanes);
    incoming.style.clipPath = "url(#signature-lanes-mask)";
    stripes.forEach(({y,h,delay,mask,edge})=>{
      const local=clamp((p-delay)/(.98-delay));
      const w=width*ease(local);
      const x=backwards ? 0 : width-w;
      const boundary=backwards ? w : x;
      set(mask,{x,y,width:w,height:h+.3});
      set(edge,{x1:boundary,y1:y,x2:boundary,y2:y+h,stroke:cue.color ?? "#dceea2",
        "stroke-opacity":.82*Math.sin(Math.PI*local),"stroke-width":2});
    });
  }
  function revealAperture(cue,p,incoming) {
    const [u,v] = cue.anchor || [.67,.48];
    const x = u * width, y = v * height;
    const outer = Math.hypot(Math.max(x,width-x),Math.max(y,height-y)) + 6;
    const expand = ease(clamp((p-.08)/.92));
    const radius = outer * expand;
    const glow = Math.sin(Math.PI * p);
    const color = cue.color || "#e4d0ff";
    incoming.style.clipPath = `circle(${radius}px at ${x}px ${y}px)`;
    show(aperture);
    set(pulse,{cx:x,cy:y,r:Math.max(13,radius+18*(1-p)),stroke:color,
      "stroke-opacity":.2*glow,"stroke-width":20*glow+1});
    set(core,{cx:x,cy:y,r:Math.max(9,radius),stroke:color,
      "stroke-opacity":.88*glow,"stroke-width":2.3});
  }
  function revealPrism(cue,p,incoming,backwards) {
    const color = cue.color || "#cbb8ff";
    const band = width / panes.length;
    show(prism);
    incoming.style.clipPath = "url(#signature-prism-mask)";
    panes.forEach(({rect,tint,edge},index) => {
      const order = backwards ? panes.length-1-index : index;
      const local = clamp((p-.048*order)/(.76));
      const t = ease(local);
      const fromBottom = (index%2===1) !== backwards;
      const h = height*t;
      const x = index*band;
      const y = fromBottom ? height-h : 0;
      const boundary = fromBottom ? y : h;
      set(rect,{x,y,width:band+.35,height:h});
      set(tint,{x,y:boundary-11,width:band+.35,height:22,fill:color,
        "fill-opacity":.17*Math.sin(Math.PI*local)});
      set(edge,{x1:x,y1:boundary,x2:x+band,y2:boundary,stroke:color,
        "stroke-opacity":.91*Math.sin(Math.PI*local),"stroke-width":2.4});
    });
  }
  function revealSlit(cue,p,incoming) {
    const color = cue.color || "#ffe3b7";
    const center = (cue.anchor?.[1] ?? .53)*height;
    const open = ease(clamp((p-.12)/.88));
    const topEdge = center*(1-open);
    const bottomEdge = height-(height-center)*(1-open);
    incoming.style.clipPath = `inset(${topEdge}px 0 ${height-bottomEdge}px 0)`;
    show(slit);
    slitLines.forEach(({wash,edge},index) => {
      const y = index ? bottomEdge : topEdge;
      const strength = Math.sin(Math.PI*p);
      set(wash,{x1:0,y1:y,x2:width,y2:y,stroke:color,
        "stroke-width":16*strength,"stroke-opacity":.18*strength});
      set(edge,{x1:0,y1:y,x2:width,y2:y,stroke:color,
        "stroke-width":1.4+strength,"stroke-opacity":.92*strength});
    });
  }
  function render(cue,p,incoming,backwards) {
    if (cue.effect === "aperture") revealAperture(cue,p,incoming);
    else if (cue.effect === "prism") revealPrism(cue,p,incoming,backwards);
    else if (cue.effect === "slit") revealSlit(cue,p,incoming);
    else if (cue.effect === "lanes") revealLanes(cue,p,incoming,backwards);
  }
  reset();
  return {reset, render, trace};
};
