/* Поле волосков: WebGL2, без библиотек. Координаты в CSS-пикселях, ось Y вниз. */
const SEG = 5, BOXES = 10;

const HAIR_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aR;      // корень
layout(location=1) in vec4 aS;      // длина, угол, фаза роста, оттенок
layout(location=2) in float aK;     // когда сбрит лучом
layout(location=3) in vec2 aC;      // подстрижен у края буквы: доля длины и когда
uniform vec2 uV; uniform float uT, uGrow, uCourse, uShadow, uW, uWind;
uniform vec4 uP;                    // указатель: xy и скорость
uniform vec4 uBox[${BOXES}];
out vec4 vC; out float vSide;
float box(vec2 p, vec4 b){ vec2 c=(b.xy+b.zw)*.5, h=(b.zw-b.xy)*.5-14.; vec2 q=abs(p-c)-h; return length(max(q,0.))+min(max(q.x,q.y),0.)-14.; }
void main(){
  float t=float(gl_VertexID/2)/float(${SEG}), side=float(gl_VertexID%2)*2.-1.;
  float k=clamp((uT-aK)/.9,0.,1.);
  float len=1.-smoothstep(.15,1.,k), heat=k>0.&&k<1.?1.-k:0.;
  len=max(len,smoothstep(aS.z*.55,aS.z*.55+.45,uGrow));
  if(uCourse>0.){
    float s=floor(uCourse), f=uCourse-s, b=floor(aS.z*6.2);
    if(b<s) len=0.;
    else if(b==s){ float d=(f*1.25*uV.y-aR.y)/110.; float g=clamp(d,0.,1.); len*=1.-smoothstep(.1,1.,g); heat=max(heat,g>0.&&g<1.?1.-g:0.); }
    len*=1.-uCourse*.05;
  }
  for(int i=0;i<${BOXES};i++){ if(uBox[i].z>uBox[i].x) len*=smoothstep(-2.,16.+aS.w*16.,box(aR,uBox[i])); }
  if(len<.02){ gl_Position=vec4(2.,2.,2.,1.); vC=vec4(0.); vSide=0.; return; }
  float L=aS.x*len*mix(mix(1.,aC.x,smoothstep(0.,.4,uT-aC.y)),1.,uGrow), a=aS.y+(aS.w-.5)*.9*t+sin(uT*1.1+aR.x*.012+aR.y*.009)*.13*t*uWind;
  vec2 dir=vec2(cos(a),sin(a)), n=vec2(-dir.y,dir.x), p=aR+dir*L*t;
  vec2 d=aR-uP.xy; float fall=exp(-dot(d,d)/14000.);
  p+=uP.zw*fall*L*t*t*.9;
  float w=uW*(1.-t*.82)*(1.+uShadow*1.6);
  p+=n*side*w + uShadow*vec2(3.,6.)*t;
  gl_Position=vec4(p.x/uV.x*2.-1.,1.-p.y/uV.y*2.,0.,1.);
  vec3 c=mix(vec3(.125,.052,.036),vec3(.36,.17,.10),t*t*.75+aS.w*.22);
  c+=vec3(.42,.25,.17)*pow(max(0.,1.-abs(t-.52)*4.),2.)*(.25+aS.w*.45);
  c=mix(c,mix(vec3(1.,.22,.08),vec3(1.,.93,.8),heat),smoothstep(0.,.5,heat));
  vC=uShadow>.5?vec4(.42,.16,.09,.20*(1.-t*.6)):vec4(c,1.); vSide=side;
}`;
const HAIR_FS = `#version 300 es
precision mediump float; in vec4 vC; in float vSide; out vec4 o;
void main(){ float a=vC.a*(1.-smoothstep(.55,1.,abs(vSide))*.55); o=vec4(vC.rgb*a,a); }`;

const FULL_VS = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
const SKIN = `#version 300 es
precision highp float; uniform vec2 uV; uniform float uD,uT,uBeamX,uBeamY,uPass,uHand; uniform vec4 uP; uniform vec3 uTone; out vec4 o;
vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,f.x),f.y); }
float cell(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float d=length(g+h2(i+g)*.9-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,uV.y*uD-gl_FragCoord.y)/uD, u=p/uV;
  float bx=abs(p.x-uBeamX), by=abs(p.y-uBeamY);
  float beam=uBeamX>-900.?exp(-bx/70.):0.; beam=max(beam,uBeamY>-900.?exp(-by/70.):0.);
  float core=uBeamX>-900.?exp(-bx*bx/6.):0.; core=max(core,uBeamY>-900.?exp(-by*by/6.):0.);
  float ph=uHand*exp(-dot(p-uP.xy,p-uP.xy)/5200.);
  if(uPass>.5){ vec3 c=vec3(1.,.27,.12)*(beam*.42+ph*.30)+vec3(1.,.9,.8)*core*.95; o=vec4(c,0.); return; }
  vec3 c=uTone;
  c*=.90+.20*ns(p*.0035+3.); c.gb*=.96+.08*ns(p*.012);
  float w=smoothstep(.0,.16,cell(p*vec2(.105,.13)+ns(p*.02)*2.)); c*=.962+.038*w;
  c*=.985+.03*h2(floor(p*uD)).x;
  vec2 l=u-vec2(.24,.10); c+=vec3(.13,.10,.08)*exp(-dot(l,l)*3.2); c*=1.-.22*smoothstep(.45,1.15,length(u-vec2(.42,.42)));
  c=mix(c,vec3(.95,.38,.24),clamp(beam*.5+ph*.42,0.,.75));
  o=vec4(c,1.);
}`;

const prog = (gl, v, f) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
  return { p, u };
};

export function createFur(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const H = prog(gl, HAIR_VS, HAIR_FS), S = prog(gl, FULL_VS, SKIN);
  const vao = gl.createVertexArray(), empty = gl.createVertexArray();
  const bR = gl.createBuffer(), bS = gl.createBuffer(), bK = gl.createBuffer(), bC = gl.createBuffer();
  let W = 0, Hh = 0, D = 1, n = 0, cols = 0, sp = 5, root, spec, trim, kill, dirty = false, dead = 0;
  const boxes = new Float32Array(BOXES * 4);
  const st = { grow: 0, course: 0, beamX: -999, beamY: -999, hand: 0, px: -999, py: -999, vx: 0, vy: 0, tone: [.875, .625, .50], wind: 1, lite: false };
  const now = () => performance.now() / 1000;

  function build(w, h, em) {
    W = w; Hh = h;
    D = Math.min(window.devicePixelRatio || 1, w * h > 1.6e6 ? 1.25 : 2);
    canvas.width = Math.round(w * D); canvas.height = Math.round(h * D);
    sp = Math.max(3.4, Math.min(5.4, em / 60));
    const len = Math.max(13, Math.min(30, em * .085));
    cols = Math.ceil(w / sp) + 4; const rows = Math.ceil(h / sp) + 6; n = cols * rows;
    root = new Float32Array(n * 2); spec = new Float32Array(n * 4); kill = new Float32Array(n).fill(1e6); dead = 0;
    for (let j = 0, i = 0; j < rows; j++) for (let c = 0; c < cols; c++, i++) {
      const x = (c - 2 + Math.random() * 1.1) * sp, y = (j - 4 + Math.random() * 1.1) * sp;
      root[i * 2] = x; root[i * 2 + 1] = y;
      // «Зачёс»: плавное поле направлений с двумя завитками
      const u = x / w, v = y / h;
      const a = .95 + .75 * Math.sin(u * 4.1 + v * 1.7) + .55 * Math.sin(v * 4.6 - u * 2.2 + 1.2);
      spec[i * 4] = len * (.6 + Math.random() * .75);
      spec[i * 4 + 1] = a + (Math.random() - .5) * .55;
      spec[i * 4 + 2] = Math.random(); spec[i * 4 + 3] = Math.random();
    }
    trim = new Float32Array(n * 2); for (let i = 0; i < n; i++) { trim[i * 2] = 1; trim[i * 2 + 1] = 1e6; }
    gl.bindVertexArray(vao);
    const at = (b, d, l, s, u) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, u); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(l, 1); };
    at(bR, root, 0, 2, gl.STATIC_DRAW); at(bS, spec, 1, 4, gl.STATIC_DRAW); at(bK, kill, 2, 1, gl.DYNAMIC_DRAW); at(bC, trim, 3, 2, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
  }
  /* Сбрить волоски внутри букв. delay(x) задаёт момент, когда до них дойдёт луч */
  function shave(ctx, delay) {
    const { width, height } = ctx.canvas, px = ctx.getImageData(0, 0, width, height).data;
    const hit = (x, y) => { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < width && y < height && px[(y * width + x) * 4 + 3] > 110; };
    const t = now();
    for (let i = 0; i < n; i++) {
      const x = root[i * 2], y = root[i * 2 + 1], l = spec[i * 4], a = spec[i * 4 + 1], dx = Math.cos(a) * l, dy = Math.sin(a) * l;
      if (hit(x, y)) { if (kill[i] > 1e5) dead++; kill[i] = t + delay(x); continue; }
      // Корень снаружи буквы, кончик внутри: подстригаем, чтобы край остался чистым
      for (let q = 1; q <= 6; q++) if (hit(x + dx * q / 6, y + dy * q / 6)) { trim[i * 2] = Math.max(.16, (q - 1) / 6); trim[i * 2 + 1] = t + delay(x); break; }
    }
    dirty = true; gl.bindBuffer(gl.ARRAY_BUFFER, bC); gl.bufferSubData(gl.ARRAY_BUFFER, 0, trim);
  }
  function fire(x, y, r) {
    const t = now(), c0 = Math.max(0, Math.floor((x - r) / sp) + 1), c1 = Math.min(cols - 1, Math.ceil((x + r) / sp) + 2);
    const r0 = Math.max(0, Math.floor((y - r) / sp) + 3), r1 = Math.min(n / cols - 1, Math.ceil((y + r) / sp) + 4);
    for (let j = r0; j <= r1; j++) for (let c = c0; c <= c1; c++) {
      const i = j * cols + c; if (kill[i] < 1e5) continue;
      const dx = root[i * 2] - x, dy = root[i * 2 + 1] - y;
      if (dx * dx + dy * dy < r * r) { kill[i] = t + Math.random() * .08; dead++; dirty = true; }
    }
  }
  function all(x, y) { const t = now(); for (let i = 0; i < n; i++) if (kill[i] > 1e5) { kill[i] = t + Math.hypot(root[i * 2] - x, root[i * 2 + 1] - y) / 1400; dead++; } dirty = true; }
  function reset() { for (let i = 0; i < n; i++) trim[i * 2 + 1] = 1e6; kill.fill(1e6); dead = 0; dirty = true; }
  function render() {
    const t = now();
    gl.viewport(0, 0, canvas.width, canvas.height);
    const skin = pass => {
      gl.useProgram(S.p); gl.bindVertexArray(empty);
      gl.uniform2f(S.u.uV, W, Hh); gl.uniform1f(S.u.uD, D); gl.uniform1f(S.u.uPass, pass); gl.uniform1f(S.u.uHand, st.hand);
      gl.uniform1f(S.u.uBeamX, st.beamX); gl.uniform1f(S.u.uBeamY, st.beamY);
      gl.uniform4f(S.u.uP, st.px, st.py, 0, 0); gl.uniform3fv(S.u.uTone, st.tone);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.disable(gl.BLEND); skin(0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (dirty) { gl.bindBuffer(gl.ARRAY_BUFFER, bK); gl.bufferSubData(gl.ARRAY_BUFFER, 0, kill); dirty = false; }
    gl.useProgram(H.p); gl.bindVertexArray(vao);
    gl.uniform2f(H.u.uV, W, Hh); gl.uniform1f(H.u.uT, t); gl.uniform1f(H.u.uWind, st.wind); gl.uniform1f(H.u.uGrow, st.grow); gl.uniform1f(H.u.uCourse, st.course);
    gl.uniform1f(H.u.uW, Math.max(.6, sp * .165)); gl.uniform4f(H.u.uP, st.px, st.py, st.vx, st.vy); gl.uniform4fv(H.u.uBox, boxes);
    for (const s of st.lite ? [0] : [1, 0]) { gl.uniform1f(H.u.uShadow, s); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, n); }
    gl.blendFunc(gl.ONE, gl.ONE); skin(1);
  }
  return { build, shave, fire, all, reset, render, st, boxes, BOXES, get done() { return n ? dead / n : 0; }, get count() { return n; } };
}
