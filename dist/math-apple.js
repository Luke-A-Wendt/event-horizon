// The two charts share one Earth-frame height history. A projective change of
// drawing coordinates fans the relativistic grid and preserves straight lines.
const release = 0.30;
const traceSeconds = 3.6;
const gridHeight = 0.32;
const fallCoefficient = gridHeight / (1 - release) ** 2;
const colors = {
  ink: '#deedf5', muted: '#9ab1c3', grid: '#385568', minor: '#283f50',
  support: '#68e99b', weight: '#ff726e', path: '#8cd9ef', paper: '#09131e'
};

function fallingDepth(u) {
  return (Math.max(0, u - release) / (1 - release)) ** 2;
}

export function appleFrame(seconds) {
  const u = Math.max(0, Math.min(1, seconds / traceSeconds));
  return {u, depth: fallingDepth(u), supported: u < release};
}

export function appleChartPoint(einstein, u, depth) {
  if (!einstein) return [u, gridHeight * depth];
  // This first map expresses Earth-fixed heights in a freely falling frame.
  // A released apple's quadratic height term cancels the grid's quadratic lift.
  const y = gridHeight * depth - fallCoefficient * u * u;
  const perspective = 1 - 0.55 * y;
  return [u / perspective, y / perspective];
}

function polyline(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.stroke();
}

function arrow(ctx, x, y, dx, dy, color, width) {
  const len = Math.hypot(dx, dy);
  const ex = x + dx, ey = y + dy;
  const nx = dx / len, ny = dy / len;
  const head = Math.min(len * .44, width * 3.2), wing = head * .60;
  polyline(ctx, [[x, y], [ex - nx * head * .55, ey - ny * head * .55]], color, width);
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - nx * head - ny * wing, ey - ny * head + nx * wing);
  ctx.lineTo(ex - nx * head + ny * wing, ey - ny * head - nx * wing);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

function label(ctx, text, x, y, size, weight, color, align = 'left') {
  ctx.fillStyle = color; ctx.font = weight + ' ' + size + 'px system-ui,sans-serif';
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y);
}

function apple(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r, r);
  polyline(ctx, [[-.06,-.54],[.01,-1.01],[.25,-1.31]], '#bba279', .15);
  ctx.beginPath(); ctx.moveTo(.03,-.96);
  ctx.bezierCurveTo(.14,-1.32,.55,-1.32,.71,-1.24);
  ctx.bezierCurveTo(.56,-1.00,.39,-.92,.03,-.96);
  ctx.fillStyle = '#75ac70'; ctx.fill();
  const skin = ctx.createRadialGradient(-.38,-.42,.04,.03,.06,1.25);
  skin.addColorStop(0,'#ffb69a'); skin.addColorStop(.25,'#e96553');
  skin.addColorStop(.68,'#bb3742'); skin.addColorStop(1,'#771f36');
  ctx.fillStyle = skin; ctx.strokeStyle = '#873441'; ctx.lineWidth = .10;
  ctx.beginPath(); ctx.moveTo(0,-.62);
  ctx.bezierCurveTo(.48,-.99,1.17,-.64,.94,.10);
  ctx.bezierCurveTo(.81,.65,.55,1.03,.14,.91);
  ctx.bezierCurveTo(-.10,.77,-.28,1.03,-.55,.80);
  ctx.bezierCurveTo(-.90,.44,-1.15,-.25,-.83,-.59);
  ctx.bezierCurveTo(-.64,-.83,-.34,-.83,0,-.62);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

function drawPanel(ctx, w, h, state, einstein) {
  const small = w < 235, pad = small ? 10 : 15;
  const cx = pad + (small ? 16 : 23), sx = w - cx - pad;
  const graphTop = Math.max(32, h * .145), graphBottom = h - (small ? 44 : 50);
  const sy = Math.max(1, Math.min((graphBottom - graphTop) / .96, sx * 1.25));
  const y0 = .5 * (graphTop + graphBottom) + .045 * sy;
  const point = (u, d) => {
    const [x,y] = appleChartPoint(einstein, u, d);
    return [cx + x * sx, y0 + y * sy];
  };
  const titleSize = Math.max(13, Math.min(21, w * .075));
  label(ctx, einstein ? 'Einstein' : 'Newton', w / 2, Math.max(titleSize, h * .073), titleSize, 600, colors.ink, 'center');

  // Fixed-height lines and equal-time slices share the apple's coordinates.
  const top = -.16, bottom = 1.10;
  const heightCurve = (d, end = 1) => Array.from({length:41}, (_,i) => point(end * i / 40, d));
  const rim = [...heightCurve(top), ...heightCurve(bottom).reverse()];
  ctx.beginPath(); rim.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath(); ctx.fillStyle = '#102131'; ctx.fill();
  for (let i = 0; i <= 6; i++) {
    polyline(ctx, heightCurve(top + (bottom - top) * i / 6), i % 2 ? colors.minor : colors.grid, .85);
  }
  for (let i = 0; i <= 12; i++) {
    polyline(ctx, [point(i/12,top), point(i/12,bottom)], i % 2 ? colors.minor : colors.grid, .85);
  }

  const track = u => point(u, fallingDepth(u));
  const history = Array.from({length:61}, (_,i) => track(state.u * i / 60));
  polyline(ctx, history, colors.path, small ? 1.8 : 2.25);
  const arrowSize = Math.max(5.0, Math.min(13.5, Math.min(sx,sy) * .066));
  const samples = small ? 15 : 24;
  for (let i = 1; i / samples <= state.u; i++) {
    const u = i / samples, d = fallingDepth(u), [x,y] = point(u,d);
    const [belowX,belowY] = point(u,d+.01);
    const length = Math.hypot(belowX-x,belowY-y);
    const dx = arrowSize * (belowX-x) / length, dy = arrowSize * (belowY-y) / length;
    if (u < release) arrow(ctx,x,y,-dx,-dy,colors.support,small ? .95 : 1.2);
    if (!einstein) arrow(ctx,x,y,dx,dy,colors.weight,small ? .95 : 1.2);
  }
  const [frontX,frontY] = track(state.u);
  ctx.fillStyle = colors.path; ctx.beginPath(); ctx.arc(frontX,frontY,small ? 2.0 : 2.65,0,2*Math.PI); ctx.fill();

  // The separate apple acts as a laboratory-height indicator, as in the clip.
  const appleX = pad + (small ? 4 : 6), appleY = y0 + gridHeight * state.depth * sy;
  const r = small ? 4.3 : 6.3, liveLen = Math.max(9, arrowSize * 1.55);
  if (state.supported) arrow(ctx,appleX,appleY-r*1.35,0,-liveLen,colors.support,small ? 1.5 : 2.1);
  if (!einstein) arrow(ctx,appleX,appleY+r,0,liveLen,colors.weight,small ? 1.5 : 2.1);
  apple(ctx,appleX,appleY,r);

  const [tx,ty] = point(0,bottom);
  const axisY = ty + (small ? 10 : 13);
  const axisFont = small ? 9 : 11;
  label(ctx,'time',cx,axisY,axisFont,500,colors.muted);
  const axisX = tx + (small ? 23 : 29);
  arrow(ctx,axisX,axisY,small ? 16 : 25,0,colors.muted,1.15);
  const [hx,hy] = point(1,.42), [upperX,upperY] = point(1,.3);
  const angle = Math.atan2(upperY-hy,upperX-hx);
  const margin = small ? 4 : 8;
  ctx.save(); ctx.translate(hx-Math.sin(angle)*margin,hy+Math.cos(angle)*margin); ctx.rotate(angle);
  label(ctx,'height',0,0,axisFont,500,colors.muted,'center');
  ctx.restore();
  const held = state.supported;
  const caption = einstein ? (held ? 'Support only' : 'Force-free') : (held ? 'Forces balance' : 'Gravity only');
  label(ctx,caption,w/2,h-16,small ? 11 : 13,600,einstein && !held ? colors.ink : held ? colors.support : colors.weight,'center');
}

function drawApple(ctx, w, h, time) {
  const state = appleFrame(time);
  ctx.save(); ctx.fillStyle = colors.paper; ctx.fillRect(0,0,w,h);
  polyline(ctx,[[w/2,13],[w/2,h-12]],'#2c4658',1);
  drawPanel(ctx,w/2,h,state,false); ctx.translate(w/2,0); drawPanel(ctx,w/2,h,state,true);
  ctx.restore();
}

export const APPLE_STUDY = {
  id: 'newton-einstein-apple', title: 'The falling apple · Newton and Einstein',
  subtitle: 'Newtonian forces and Einsteinian free fall',
  model: 'Local uniform-field comparison', duration: 5.52, controls: [],
  description: 'Two apples fall together. Time advances to the right on both charts. Green arrows show upward support. Red arrows show Newtonian gravity. The apple left of each grid shows its present height, and the light-blue trace records its history.',
  equation: 'm d²y/dt² = N − mg     ·     ∇ᵤu = 0 in free fall',
  formula: 'm\\ddot{y}=N-mg,\\qquad a^\\mu=u^\\nu\\nabla_\\nu u^\\mu=0\\quad\\text{(free fall)}',
  writeup: 'Take height y upward. While the apple is held, the support force N equals its Newtonian weight mg. At release N drops to zero, so its height decreases by ½gΔt². In relativity an accelerometer on the held apple reads about g upward. Once released, it reads zero as the apple follows a geodesic. The symbol ∇ᵤu denotes the change of its four-velocity u along that path, accounting for the coordinates. On the right, lines of fixed Earth-frame height bend away from that straight free-fall path. The curved grid illustrates a choice of coordinates near Earth. Measuring tidal differences between nearby falling paths would reveal spacetime curvature.',
  sourceUrl: 'https://www.einstein-online.info/en/spotlight/geometry_force/',
  sourceTitle: 'Einstein Online · Gravity from weightlessness to curvature',
  draw: drawApple
};
