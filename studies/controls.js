// Camera and movement controls share screen-space axes between mouse, keys and touch.
export function controls({canvas, turn, top, zoom, walk, cancel}) {
  const joy = document.querySelector('#joy'), thumb = document.querySelector('#thumb');
  const keys = new Set(), fingers = new Map();
  let axisX = 0, axisY = 0, dragging = null, pinchDistance = 0;
  const distance = () => {
    const [a,b] = [...fingers.values()];
    return a && b ? Math.hypot(a.x-b.x,a.y-b.y) : 0;
  };
  function clear() {
    keys.clear(); fingers.clear(); dragging = null; pinchDistance = axisX = axisY = 0;
    thumb.style.transform = '';
  }
  document.querySelector('#turnL').onclick = () => turn(-1);
  document.querySelector('#turnR').onclick = () => turn(1);
  document.querySelector('#top').onclick = top;
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',() => { if (document.hidden) clear(); });
  const movement = ['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  window.addEventListener('keydown',e => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (movement.includes(e.code)) {
      e.preventDefault(); keys.add(e.code); cancel();
    } else if (!e.repeat) {
      if (e.code === 'KeyQ') turn(-1);
      if (e.code === 'KeyE') turn(1);
      if (e.code === 'KeyT') top();
    }
  });
  window.addEventListener('keyup',e => keys.delete(e.code));
  canvas.addEventListener('wheel',e => {e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.09));},{passive:false});
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (fingers.size === 1) dragging = {x:e.clientX,y:e.clientY,origin:e.clientX,drag:false};
    else { dragging=null; pinchDistance=distance(); }
  };
  canvas.onpointermove = e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (fingers.size === 2) {
      const now=distance();
      if (pinchDistance>4 && now>4) zoom(now/pinchDistance);
      pinchDistance=now;
    } else if (dragging) {
      const dx=e.clientX-dragging.origin;
      if (Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y)>10) dragging.drag=true;
      if (Math.abs(dx)>52) {turn(dx>0?-1:1);dragging.origin=e.clientX;}
    }
  };
  canvas.onpointerup = e => {
    if (dragging && !dragging.drag && fingers.has(e.pointerId)) walk(e.clientX,e.clientY);
    fingers.delete(e.pointerId); dragging=null;
  };
  canvas.onpointercancel = e => {fingers.delete(e.pointerId);dragging=null;};
  function steer(e) {
    const rect=joy.getBoundingClientRect(), max=rect.width*.34;
    const x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2;
    const divisor=Math.max(max,Math.hypot(x,y));
    axisX=x/divisor; axisY=y/divisor;
    thumb.style.transform='translate('+axisX*max+'px,'+axisY*max+'px)';
  }
  joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);cancel();steer(e);};
  joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))steer(e);};
  joy.onlostpointercapture=()=>{axisX=axisY=0;thumb.style.transform='';};
  return () => {
    if (document.querySelector('dialog[open]')) return [0,0];
    const has=(a,b)=>Number(keys.has(a)||keys.has(b));
    const x=axisX+has('ArrowRight','KeyD')-has('ArrowLeft','KeyA');
    const y=axisY+has('ArrowDown','KeyS')-has('ArrowUp','KeyW');
    const n=Math.max(1,Math.hypot(x,y));
    return [x/n,y/n];
  };
}
