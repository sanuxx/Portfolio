(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,52344,a=>{"use strict";var b=a.i(11106),c=a.i(90072),d=a.i(8560),e=a.i(74689),f=a.i(71451);let g=Math.PI/180,h=(a,b,c)=>a+(b-a)*c,i=`
  varying vec3 vHue; varying float vLight, vSoft;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    float a = vSoft > .5 ? pow(max(0., 1. - d), 2.) : smoothstep(1., .1, d);
    gl_FragColor = vec4(vHue * vLight * a, 1.);
  }`,j=`
  uniform float uClear, uTime, uGrown, uNight, uRain; uniform vec3 uSun, uSunColour, uAir, uSoft, uEye;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  float cloud(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
  vec3 air(vec3 c, vec3 at) { vec3 v = at - uEye; float far = 1. - exp(-pow(length(v) * .0105 * uClear, 2.)); return mix(c, uAir + uSunColour * .22 * pow(max(dot(normalize(v), uSun), 0.), 8.), far); }`,k=`
  vec3 wind(vec3 p, float way) { float s = way * way * .0011; float g = sin(uTime * .7 + p.x * .22) + .5 * sin(uTime * 1.7 + p.z * .5); return p + vec3(g, 0., g * .4) * s; }`,l=`
  varying vec2 vUv; uniform mat4 uBack; uniform vec3 uTop;
  void main() {
    vec4 q = uBack * vec4(vUv * 2. - 1., 1., 1.); vec3 d = normalize(q.xyz / q.w - uEye);
    float h = max(d.y, 0.), s = max(dot(d, uSun), 0.);
    vec3 c = mix(uAir, uTop, 1. - exp(-h * 5.));
    vec2 p = d.xz / (h + .22);
    float m = cloud(p * 1.1 + uTime * .012), n = cloud(p * 2.7 - uTime * .008 + m);
    float bank = smoothstep(.42, .8, m * .65 + n * .4) * smoothstep(.0, .16, d.y);
    c = mix(c, mix(uTop * .7 + uAir * .35, uAir * 1.1 + uSunColour * (.12 + .5 * pow(s, 10.)), n), bank * mix(.62, .3, uNight));
    float disc = pow(s, mix(900., 2600., uNight)) * mix(1., .45, uNight), glow = pow(s, 30.) * .34 + pow(s, 5.) * .13;
    c += uSunColour * (glow + disc * 2.2) * (1. - uRain * .55);
    // Stars
    vec2 g = vec2(atan(d.x, -d.z), d.y) * 110.; vec2 cell = floor(g); float k = hash(cell);
    vec2 o = g - cell - .5 - (vec2(hash(cell + 3.), hash(cell + 8.)) - .5) * .7;
    c += vec3(.85, .92, 1.) * step(.88, k) * exp(-dot(o, o) * 70.) * uNight * smoothstep(.02, .25, d.y) * (1. - bank) * (.7 + .5 * sin(uTime * 2. + k * 900.)) * (k - .85) * 9.;
    // Woods far away, in the mist
    float a = atan(d.x, -d.z);
    for (int i = 0; i < 3; i++) { float f = float(i), t = .058 - f * .017 + (cloud(vec2(a * (9. + f * 7.) + f * 31., f)) - .45) * (.075 - f * .012); float inside = smoothstep(t + .006, t - .006, d.y); vec3 w = mix(uAir * .97, uTop * .28 + uSoft * vec3(.05, .08, .04), .2 + f * .2); c = mix(c, w, inside); glow *= 1. - inside * .9; disc *= 1. - inside; }
    gl_FragColor = vec4(sqrt(c), clamp(glow * 1.5 + disc, 0., 1.));
  }`,m=`
  varying vec3 vAt; uniform sampler2D uMap, uBump; uniform float uSeed, uCrown;
  void main() {
    float far = length(vAt - uEye), k = smoothstep(1.2, 5., far);
    vec2 p = vAt.xz; mat2 turn = mat2(.8, .6, -.6, .8);
    vec3 a = texture2D(uMap, p * 1.55).rgb, b = texture2D(uMap, turn * p * .27).rgb, c = mix(a, b, k * .75); c *= c;
    vec3 n = mix(texture2D(uBump, p * 1.55).rgb, texture2D(uBump, turn * p * .27).rgb, k * .75) * 2. - 1.; n = normalize(vec3(n.x * 1.4, n.z, -n.y * 1.4));
    float patchy = cloud(p * .35);
    c = mix(c, vec3(.075, .105, .03) * (.6 + patchy), smoothstep(1.2, 7., length(p)) * .75);
    float sun = max(dot(n, uSun), 0.) * 1.7 + pow(max(dot(n, normalize(uSun + normalize(uEye - vAt))), 0.), 24.) * (.12 + uRain * .7);
    // The shade under the crown, with spots of light in it
    vec2 s = p + uSun.xz / max(uSun.y, .3) * uCrown * .5; float in_ = smoothstep(1.15, .35, length(s) / max(uCrown, .02)) * smoothstep(.02, .3, uCrown);
    float spots = smoothstep(.55, .75, noise(p * 2.6 + uTime * .12) * .6 + noise(p * 6. - uTime * .1) * .4);
    float shade = 1. - in_ * (.86 - spots * .55);
    float foot = 1. - .75 * exp(-max(length(p) - uCrown * .09, 0.) / max(uCrown * .09, .02)) * step(.03, uCrown);
    c *= uSoft * (.55 + .45 * shade) * foot * (.5 + .5 * n.y) + uSunColour * sun * shade;
    // The light of the seed in the soil
    float d = length(p); c += (c * 5. + .03) * vec3(1., .55, .2) * uSeed * exp(-d * 15.) * (.35 + max(dot(n, normalize(vec3(-p.x, .05, -p.y))), 0.) * 1.6);
    gl_FragColor = vec4(sqrt(mix(air(c, vAt), uAir * .97, smoothstep(22., 120., far * uClear))), 0.);
  }`,n=`
  attribute vec3 along; attribute vec2 grow; varying vec3 vAt, vN, vT, vB; varying vec2 vUv; varying float vR, vWay;
  void main() {
    float left = max(uGrown - grow.x, 0.); vR = grow.y * pow(left / (14.5 + .4 - grow.x), 1.45) + min(left * .035, .0019);
    vec3 p = wind(position, grow.x) + normal * vR;
    vAt = p; vN = normal; vB = along; vT = cross(normal, along); vUv = uv; vWay = grow.x;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`,o=`
  varying vec3 vAt, vN, vT, vB; varying vec2 vUv; varying float vR, vWay; uniform float uSeed; uniform sampler2D uMap, uBump;
  void main() {
    if (vWay > uGrown) discard;
    vec3 t = texture2D(uBump, vUv).rgb * 2. - 1.; float young = smoothstep(.035, .006, vR);
    vec3 n = normalize(normalize(vN) * t.z + (normalize(vT) * t.x + normalize(vB) * t.y) * 1.5 * (1. - young));
    vec3 c = texture2D(uMap, vUv).rgb; c = c * c * 1.5; c = mix(c, vec3(.16, .3, .06), young);
    vec3 v = normalize(uEye - vAt);
    float deep = mix(.3, 1., smoothstep(uGrown * .75, uGrown * .15, vAt.y)) * mix(.45, 1., smoothstep(0., .5 * min(uGrown * .2, 1.), vAt.y));
    float rim = pow(1. - max(dot(n, v), 0.), 3.) * max(dot(-v, uSun) * .6 + .4, 0.);
    c *= uSoft * (.75 + .35 * n.y) * deep + uSunColour * (max(dot(n, uSun), 0.) * 1.5 + rim * 1.8) * mix(.5, 1., deep);
    c += vec3(.5, .42, .1) * young * uSeed * exp(-vAt.y * 22.) * .5;
    gl_FragColor = vec4(sqrt(air(c, vAt)), 0.);
  }`,p=`
  attribute vec3 at, to; attribute vec4 life; attribute vec2 roll; varying vec3 vAt, vN; varying vec2 vUv; varying float vDeep, vTone;
  void main() {
    float one = 1. - life.w, open = smoothstep(0., mix(1., .06 + life.y * .5, one), uGrown - life.y) * (1. - smoothstep(life.z, life.z * 1.35, uGrown - life.y));
    float size = life.x * open;
    vec3 root = at; if (life.z > 49. && life.z < 51.) { root = vec3(.02 * uGrown, uGrown - .024 - life.y * .1, .01 * uGrown); size = life.x * smoothstep(.01, .13, uGrown - life.y) * (1. + min(uGrown, 1.4) * 1.3) * (1. - smoothstep(1.7, 2.5, uGrown)); }
    vec3 y = to, x = normalize(cross(y, abs(y.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0))), z = cross(x, y);
    float a = roll.x * life.w; x = x * cos(a) + z * sin(a); z = cross(x, y);
    float flutter = sin(uTime * (2. + roll.y * 2.) + roll.x * 5.) * (.05 + uRain * .06);
    vec2 q = position.xy; float bend = q.y * q.y * mix(.3, .42, one) + abs(q.x) * abs(q.x) * mix(.5, -.55, one) + flutter * q.y;
    vec3 p = wind(root, life.y) + (x * q.x + y * q.y) * size; p += (one > .5 ? vec3(0., -1., 0.) : z) * bend * size;
    vN = normalize(z + (one > .5 ? vec3(0.) : y * q.y * -.5));
    float tall = uGrown * .74; vec3 r = (p - vec3(0., tall * .68, 0.)) / vec3(tall * .62, tall * .42, tall * .62);
    vDeep = one > .5 ? 1. : smoothstep(.25, 1.05, length(r)) * (.72 + .28 * smoothstep(-.7, .7, r.y));
    if (one < .5) vN = normalize(vN * .55 + normalize(r + 1e-4));
    vTone = roll.y; vAt = p; vUv = vec2((uv.x + life.w) * .5, mix(uv.y, 1. - uv.y, one));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`,q=`
  varying vec3 vAt, vN; varying vec2 vUv; varying float vDeep, vTone; uniform sampler2D uMap;
  void main() {
    vec4 t = texture2D(uMap, vUv); vec2 px = fwidth(vUv) * vec2(1024., 512.);
    if (t.a * (1. + max(0., log2(max(px.x, px.y))) * .28) < .5) discard;
    vec3 c = t.rgb * t.rgb * mix(vec3(.55, .8, .5), vec3(.95, .98, .62), vTone), v = normalize(uEye - vAt), n = normalize(vN);
    float side = dot(n, uSun), through = pow(max(dot(-v, uSun), 0.), 3.) * .9 + .25;
    vec3 light = uSoft * (.62 + .4 * n.y) * mix(.22, 1., vDeep) + uSunColour * (max(side, 0.) * .95 + max(-side * .5 + .5, 0.) * through * vec3(.95, 1.02, .36)) * mix(.1, 1., vDeep * vDeep);
    light += pow(max(dot(reflect(-uSun, n), v), 0.), 18.) * uSunColour * (.1 + uRain * .3);
    gl_FragColor = vec4(sqrt(air(c * light, vAt)), 0.);
  }`,r=`
  attribute vec4 place; attribute float look; varying vec2 vUv; varying vec3 vAt; varying float vUp;
  void main() {
    vec2 q = position.xy; vec3 p = vec3(place.x, -.02, place.y);
    vec3 side = normalize(vec3(p.z - uEye.z, 0., uEye.x - p.x));
    float g = sin(uTime * 1.3 + place.x * .5 + place.y * .3) * .09 + sin(uTime * 3.1 + place.x * 3.) * .025;
    p += side * (q.x + g * q.y * q.y * (1. + uRain)) * place.z; p.y += q.y * place.z;
    vUp = q.y; vAt = p; float n = floor(place.w); vUv = vec2((mod(n, 4.) + mix(.005, .995, look > .5 ? uv.x : 1. - uv.x)) / 4., (floor(n / 4.) + mix(.005, .99, uv.y)) / 2.);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`,s=`
  varying vec2 vUv; varying vec3 vAt; varying float vUp; uniform sampler2D uMap; uniform float uSoftness, uCrown;
  void main() {
    vec4 t = texture2D(uMap, vUv, uSoftness); float d = length(vAt - uEye);
    float a = t.a * smoothstep(.0, .2, vUp) * (1. - smoothstep(.84, .9, vUp)) * smoothstep(.7, 2.6, d);
    if (a < .02) discard;
    vec3 c = t.rgb * t.rgb * vec3(.95, 1.1, .62);
    float back = pow(max(dot(normalize(vAt - uEye), uSun), 0.), 3.), shade = 1. - .75 * smoothstep(1.1, .4, length(vAt.xz) / max(uCrown, .02)) * step(.3, uCrown);
    c *= mix(.3, 1.15, vUp) * (uSoft * .7 + uSunColour * (.3 + back * 1.1) * shade);
    gl_FragColor = vec4(sqrt(air(c, vAt)) * a, a);
  }`,t=`
  attribute vec4 seed; uniform float uScale, uSpan; varying float vOn; varying float vKind;
  void main() {
    vec3 p = position; vKind = seed.w; float s;
    if (seed.w > .5) { vOn = 1.; s = .32; } // The lights in the tree
    else { float t = uTime * (.05 + seed.x * .05) + seed.y; p = (fract(position + vec3(sin(t * 3. + seed.z * 9.) * .08, t * .22, cos(t * 2.3) * .06)) - vec3(.5, .0, .5)) * vec3(1.7, .8, 1.3) * uSpan; vOn = pow(max(sin(uTime * (1. + seed.x) + seed.y * 30.), 0.), 2.); s = uSpan * .006 * (.5 + seed.z); }
    vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(s * uScale / max(-v.z, .01), 0., 90.);
    vKind = seed.w > .5 ? 1. + seed.x : 0.;
  }`,u=`
  varying float vOn, vKind; uniform float uLit;
  void main() {
    vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q), g = exp(-r * 5.) - .007; if (g <= 0.) discard;
    float on = vKind > .5 ? smoothstep(vKind - 1., vKind - .8, uLit) * (1.1 + .15 * sin(uTime * 2. + vKind * 40.)) : vOn * (.18 + uNight * .8) * (1. - uRain);
    gl_FragColor = vec4((vec3(1., .72, .34) * g + vec3(1., .95, .8) * exp(-r * 40.)) * on, 0.);
  }`,v=`
  attribute vec4 seed; varying vec2 vUv; varying float vFace; varying vec3 vAt;
  void main() {
    float t = fract(uTime * (.035 + seed.x * .03) + seed.y), a = uTime * (1.2 + seed.z * 1.6) + seed.y * 40.;
    vec3 p = vec3((seed.x - .5) * 15. + sin(a * .5) * .9 + t * 2.5, mix(8.5, 0., t), (seed.z - .5) * 13. + cos(a * .4) * .8);
    vec3 x = vec3(cos(a), sin(a * .7) * .6, sin(a)), y = normalize(cross(x, vec3(.3, .4, 1.)));
    vFace = abs(sin(a)); p += (normalize(x) * position.x + y * (position.y - .5)) * .2; vAt = p; vUv = vec2(uv.x * .5, uv.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`,w=`
  varying vec2 vUv; varying float vFace; varying vec3 vAt; uniform sampler2D uMap; uniform float uFall;
  void main() { vec4 t = texture2D(uMap, vUv); if (t.a < .5 || uFall < .05) discard; gl_FragColor = vec4(sqrt(air(t.rgb * t.rgb * vec3(1.5, 1.05, .35) * (uSoft * .7 + uSunColour * (.3 + vFace)), vAt)), 0.); }`,x=`
  varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uFrom;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() { vec2 s = (uFrom - vUv) / 26. * .92, p = vUv + s * hash(gl_FragCoord.xy); float l = 0., w = 1.; for (int i = 0; i < 26; i++) { l += texture2D(uMap, p).a * w; w *= .955; p += s; } gl_FragColor = vec4(l / 15.); }`,y=`
  varying vec2 vUv; uniform sampler2D uMap, uRays; uniform vec2 uScreen, uText; uniform float uShade;
  void main() {
    vec3 c = texture2D(uMap, vUv).rgb; c *= c;
    vec2 e = 1.5 / vec2(textureSize(uRays, 0)); float r = (texture2D(uRays, vUv + e).r + texture2D(uRays, vUv - e).r + texture2D(uRays, vUv + vec2(e.x, -e.y)).r + texture2D(uRays, vUv + vec2(-e.x, e.y)).r) * .25;
    c += uSunColour * r * .62;
    if (uRain > .01) for (int i = 0; i < 3; i++) { float f = float(i), z = 1. + f * .7; vec2 p = vec2((vUv.x + vUv.y * .06) * uScreen.x / uScreen.y, vUv.y) * vec2(58., 2.4) * z; float col = floor(p.x), k = hash(vec2(col, f)); p.y += uTime * (3.4 + k * 1.6) * (1.2 - f * .12) + k * 20.; float row = hash(vec2(col, floor(p.y) + f * 9.)), y = fract(p.y); c += uAir * .5 * uRain * step(.72, row) * smoothstep(.5, .0, abs(fract(p.x) - .5) * (4. + f)) * smoothstep(0., .1, y) * smoothstep(.42, .1, y) * (.75 - f * .2); }
    // Darker behind the words
    vec2 q = uText.x > .5 ? vec2(vUv.x * .95, (vUv.y - .48) * .85) : vec2((vUv.x - .5) * .35, vUv.y * 1.25);
    c *= 1. - uShade * exp(-dot(q, q) * 5.);
    vec2 v = vUv - .5; c *= 1. - .7 * smoothstep(.25, .95, dot(v, v) * 1.9);
    c = c * 1.12 * (1. + c * .1) / (1. + c * .5); c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1.1);
    c = sqrt(max(c, 0.)); c = mix(c, c * c * (3. - 2. * c), .5);
    gl_FragColor = vec4(c + (hash(gl_FragCoord.xy + fract(uTime) * 71.) - .5) * .028, 1.);
  }`,z="varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }",A=[[-.6,0,1.1,.62,0],[0,0,.62,.3,.01],[.36,.06,.46,.2,.035],[1,.17,.52,.27,.09],[1.5,.95,2.7,.6,.55],[2,2.9,7.6,1.15,1.65],[2.5,5.2,14,1.4,3.1],[3,8.2,21,1.5,4.4],[4,13,29,1.6,5.9],[5,14.5,35,1.9,6]],B=[[-.6,"#04070f","#0d1624","#28384f","#33425c",-.3,.34,1,0],[.1,"#070d1b","#1b2a40","#33465f","#4a5c7c",-.3,.3,.8,0],[1,"#33587e","#d6a47c","#84867e","#f2a75e",.16,.2,0,0],[1.55,"#3f6f9e","#d9cfae","#9aa69c","#ffd596",.2,.42,0,0],[2,"#33434c","#8b9a9b","#94a5a2","#5f6c66",.2,.5,0,1],[2.45,"#28343f","#6d7480","#6d7986","#7a6a5c",.22,.4,0,.6],[3,"#03060f","#0e1b31","#2b4058","#8fa6cc",.24,.36,1,0],[3.4,"#0d1734","#4a4c69","#48567a","#a08896",.3,.3,.5,0],[4,"#2f6ea8","#dccba6","#9fb0ae","#ffcf90",.25,.3,0,0],[5,"#32507f","#f2a564","#93887e","#ffa650",.21,.15,0,0]],C=(a,b)=>{let c=0;for(;c<a.length-2&&a[c+1][0]<=b;)c++;return c};a.s(["startGrowing",0,async function(a,D,E){let F=[...a.querySelectorAll("li")],G=[...a.querySelectorAll(".journey-moment")],H=a.querySelector("h2"),I=a.querySelector(".journey-place"),J=a.querySelector(".journey-end"),K=[...a.querySelectorAll(".journey-light")],L=Number(a.style.getPropertyValue("--intro")),M=F.length*Number(a.style.getPropertyValue("--each")),N=new c.H5,O=async(a,d,e=!0)=>{let f=await N.loadAsync((0,b.x)(`/${a}.webp`));return d&&(f.colorSpace=c.nj),e&&(f.wrapS=f.wrapT=c.FP),f.anisotropy=4,f},[P,Q]=await Promise.all([async function(a,b){let[d,g,h,i,D,E]=await Promise.all([a("tree/bark",!1),a("tree/bark-n",!1),a("tree/soil",!1),a("tree/soil-n",!1),a("tree/leaves",!1,!1),a("life/grass",!1,!1)]),F=[d,g,h,i,D,E],G=(0,f.f)(23),H=()=>({value:new c.cE}),I=(a=0)=>({value:a}),J=()=>({value:new c.Es}),K={uClear:I(1),uTime:I(),uGrown:I(),uNight:I(),uRain:I(),uSun:H(),uSunColour:J(),uAir:J(),uSoft:J(),uTop:J(),uEye:H(),uBack:{value:new c.nd},uSeed:I(),uCrown:I(),uSoftness:I(),uScale:I(),uSpan:I(),uLit:I(),uFall:I(),uShade:I(),uScreen:{value:new c.wq(1,1)},uText:{value:new c.wq(1,0)}},L=(a,b,d={},e={})=>new c.Zg({uniforms:{...K,...e},vertexShader:j+k+a,fragmentShader:j+b,...d}),M=new c.P6,N=new c.zm(34,1,.03,400),O=(a,b,d,e=!1)=>{let f=e?new c.sy(a,b):new c.kE(a,b);return f.frustumCulled=!1,f.renderOrder=d,M.add(f),f},{wood:P,leaves:Q,tips:R}=function(){let a=(0,f.f)(41),b=c.cE,d=new b(0,1,0),e=[],g=[],h=[],i=[],j=[],k=[],l=[],m=[],n=[],o=[],p=[],q=(b,c,d,e,f,g)=>{l.push(b.x,b.y,b.z),m.push(c.x,c.y,c.z),n.push(d,e,f,g),o.push(6.283*a(),a())},r=(a,c,e)=>{let f=new b().crossVectors(a,Math.abs(a.y)>.9?new b(1,0,0):d).normalize().applyAxisAngle(a,c);return a.clone().multiplyScalar(Math.cos(e)).addScaledVector(f,Math.sin(e)).normalize()},s=(c,f,l,m,n,o,p)=>{let t=Math.max(3,Math.round(l/(p?.34:.1))),u=p<=0?16:1===p?10:2===p?7:4,v=c.clone(),w=f.clone().normalize(),x=new b(a()-.5,a()-.5,a()-.5),y=e.length/3,z=new b().crossVectors(w,Math.abs(w.y)>.9?new b(1,0,0):d).normalize(),A=new b;for(let b=0;b<=t;b++){let c=a=>0===p?Math.pow(a/t,2.4):a/t,f=c(b),B=m+(n-m)*f;z.addScaledVector(w,-z.dot(w)).normalize(),A.crossVectors(w,z);for(let a=0;a<=u;a++){let c=a/u*Math.PI*2,d=z.clone().multiplyScalar(Math.cos(c)).addScaledVector(A,Math.sin(c)),n=0===p?1+Math.exp(-(f*l)/.42)*(.75+.45*Math.cos(5*c+1))+.05*Math.sin(3*c+5*f):1;if(e.push(v.x,v.y,v.z),g.push(d.x,d.y,d.z),h.push(w.x,w.y,w.z),i.push(a/u*Math.max(1,Math.round(6*m)),(o+f*l)*.55),j.push(o+f*l,B*n),b&&a){let c=y+b*(u+1)+a,d=c-u-1;k.push(d-1,d,c-1,d,c,c-1)}}if(b===t)break;let C=o+f*l;if(p>=2)for(let b=0;b<(p>2?2:1);b++)q(v,r(w,6.283*a(),.5+.9*a()),.75+.45*a(),C,p>2?99:5,1);else 1===p&&q(v,r(w,6.283*a(),.8+.5*a()),.8+.3*a(),C,2.6,1);v.addScaledVector(w,l*(c(b+1)-f)),x.x+=(a()-.5)*.9,x.y+=(a()-.5)*.9,x.z+=(a()-.5)*.9,x.clampLength(0,1),w.addScaledVector(x,p<0?.05:0===p?.03*f:.085),p>0&&w.addScaledVector(d,.02),p<0&&(w.y=-.07-.07*f),w.normalize(),p>0&&p<4&&f>.3&&a()<[0,.3,.3,.16][p]&&s(v,r(w,6.283*a(),.6+.5*a()),l*(.45+.2*a()),.5*B,.14*B,C,p+1)}return{p:v,d:w,way:o+l}},t=(b,c,d,e,f)=>{if(f>4||e>13.7){p.push(b.clone());for(let d=0;d<4;d++)q(b,r(c,6.283*a(),1.1*a()),.8+.45*a(),e,99,1);return}let g=1===f?6:.45>a()?3:2,h=6.283*a();for(let i=0;i<g;i++){let j=1===f?i?.72+.36*a():.12:.3+.4*a(),k=Math.min(14.2-e,[0,3.6,2.9,2.3,1.7][f]*(.8+.4*a())),l=d*(1===f?.5:.68)*(.85+.25*a()),m=s(b,r(c,h+i/g*6.283,j),k,l,.62*l,e,f);t(m.p,m.d,.62*l,m.way,f+1)}},u=s(new b(0,-.02,0),new b(.02,1,.01),3.1,.52,.38,0,0);t(u.p,u.d,.4,u.way,1);for(let c=0;c<8;c++){let d=c/8*6.283+.5*a();s(new b(.3*Math.cos(d),.2,.3*Math.sin(d)),new b(Math.cos(d),-.25,Math.sin(d)),1.7+1.6*a(),.17,.02,3.5+a(),-1)}for(let[a,c]of[[.012,.15],[.016,3.3],[.09,1.9],[.1,5]])q(new b,new b(Math.cos(c),a>.05?1.5:.75,.8*Math.sin(c)).normalize(),a>.05?.05:.085,a,50,0);for(let[a,c,d]of[[.2,.09,.4],[.27,.11,3.4],[.36,.13,1.9],[.46,.16,5],[.58,.19,.9],[.7,.2,3.9]])q(new b(.02*a,a-.02,.01*a),new b(Math.cos(d),.62,.8*Math.sin(d)).normalize(),c,a,a<.15?1.1:1.6,0);for(let c=0;c<74;c++){let d=.75+c/74*2.2,e=2.4*c;q(new b(.02*d,d,.01*d),new b(Math.cos(e),.35+.8*a(),Math.sin(e)).normalize(),.45+.45*a(),d,2.5+a(),1)}let v=new c.ld,w=(a,b,d,e)=>a.setAttribute(b,new c.ki(d,e));w(v,"position",e,3),w(v,"normal",g,3),w(v,"along",h,3),w(v,"uv",i,2),w(v,"grow",j,2),v.setIndex(k);let x=new c.Kx,y=new c.CQ(1,1,2,3).translate(0,.5,0);for(let[a,b,d]of(x.index=y.index,x.setAttribute("position",y.getAttribute("position")),x.setAttribute("uv",y.getAttribute("uv")),[["at",l,3],["to",m,3],["life",n,4],["roll",o,2]]))x.setAttribute(a,new c.VZ(new Float32Array(b),d));return x.instanceCount=l.length/3,{wood:v,leaves:x,tips:p}}();O(P,L(n,o,{},{uMap:{value:d},uBump:{value:g}}),0),O(Q,L(p,q,{side:c.Vs},{uMap:{value:D}}),1),O(new c.x5(170,48).rotateX(-Math.PI/2),L("varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",m,{},{uMap:{value:h},uBump:{value:i}}),2),O(new c.CQ(2,2),L(z,l,{depthWrite:!1,depthFunc:c.WO}),3);let S=O(new c.Gu(1,40,28),L("varying vec3 vN, vAt; void main() { vN = normalize(normalMatrix * normal); vec4 p = modelMatrix * vec4(position * (1. + .1 * position.y * position.y), 1.); vAt = position; gl_Position = projectionMatrix * viewMatrix * p; }","varying vec3 vN, vAt; uniform float uSeed; void main() { float a = atan(vAt.z, vAt.x), g = cloud(vec2(a * 3., vAt.y * 9.)), line = smoothstep(.09, .0, abs(vAt.x * .9 + (g - .5) * .3)); float rim = pow(1. - max(vN.z, 0.), 2.); vec3 c = mix(vec3(.10, .045, .02), vec3(.3, .15, .06), g) * (uSoft * 1.6 + max(vN.y, 0.) * .5); c += vec3(1., .5, .16) * uSeed * (line * 2.2 + rim * .55 + .1); gl_FragColor = vec4(sqrt(c), 0.); }"),0);S.rotation.set(.5,.5,1.05);let T=Array.from({length:2600},(a,b)=>{let c=6.283*G(),d=1.25+42*Math.pow(b/2600,1.5);return[Math.cos(c)*d,Math.sin(c)*d,(.32+.36*G())*(1+Math.min(d/30,.6)),Math.floor(8*G())]}).sort((a,b)=>a[1]-b[1]),U=new c.Kx,V=new c.CQ(1,1,1,3).translate(0,.5,0);U.index=V.index,U.setAttribute("position",V.getAttribute("position")),U.setAttribute("uv",V.getAttribute("uv")),U.setAttribute("place",new c.VZ(new Float32Array(T.flat()),4)),U.setAttribute("look",new c.VZ(Float32Array.from(T,()=>G()),1)),O(U,L(r,s,{transparent:!0,depthWrite:!1,side:c.Vs,blending:c.UM,blendSrc:c.Vt,blendDst:c.oL,blendSrcAlpha:c.DB,blendDstAlpha:c.oL},{uMap:{value:E}}),4);let W=[],X=[[-5,6],[-3,9],[1,10.5],[4,8.6],[5.6,5.6],[1.6,6.2]],Y=a=>W.reduce((b,c)=>b+9/(.4+Math.hypot(c.x-a.x,(c.y-a.y)*1.6)),0);for(let a=0;a<b;a++){let[b,c]=X[a%X.length];W.push([...R].filter(a=>!W.includes(a)).sort((a,d)=>Math.hypot(a.x-b,a.y-c)-.15*a.z+Y(a)-(Math.hypot(d.x-b,d.y-c)-.15*d.z+Y(d)))[0])}let Z=new c.ld,$=[],_=[];for(let a=0;a<130;a++)$.push(G(),G(),G()),_.push(G(),G(),G(),0);W.forEach((a,c)=>{$.push(a.x,a.y-.25,a.z+.5),_.push(c/b,0,0,1)}),Z.setAttribute("position",new c.ki($,3)),Z.setAttribute("seed",new c.ki(_,4)),O(Z,L(t,u,{transparent:!0,depthWrite:!1,blending:c.UM,blendSrc:c.Vt,blendDst:c.Vt,blendSrcAlpha:c.DB,blendDstAlpha:c.Vt}),5,!0);let aa=new c.Kx,ab=new c.CQ(1,1).translate(0,.5,0);aa.index=ab.index,aa.setAttribute("position",ab.getAttribute("position")),aa.setAttribute("uv",ab.getAttribute("uv")),aa.setAttribute("seed",new c.VZ(Float32Array.from({length:200},()=>G()),4));let ac=O(aa,L(v,w,{side:c.Vs},{uMap:{value:D}}),1),ad=new c.qL(4,4,{samples:4}),ae=new c.qL(4,4,{depthBuffer:!1}),af=new c.Sc(-1,1,1,-1,0,1),ag={value:new c.wq},ah=(a,b,d)=>{let e=new c.P6,f=new c.kE(new c.CQ(2,2),new c.Zg({uniforms:{...K,...b},vertexShader:z,fragmentShader:(d?j:"")+a,depthTest:!1,depthWrite:!1}));return f.frustumCulled=!1,e.add(f),e},ai=ah(x,{uMap:{value:ad.texture},uFrom:ag},!1),aj=ah(y,{uMap:{value:ad.texture},uRays:{value:ae.texture}},!0),ak=(a,b)=>{let c=C(A,a),d=a=>Math.log(A[a][b]+.02),f=a=>A[a][0],g=f(c),h=f(c+1),i=(0,e.O)((a-g)/(h-g)),j=(d(c+1)-d(c))/(h-g),k=a=>{if(a<=0||a>=A.length-1)return 0;let b=(d(a)-d(a-1))/(f(a)-f(a-1)),c=(d(a+1)-d(a))/(f(a+1)-f(a));return b*c<=0?0:2*b*c/(b+c)},l=k(c)*(h-g),m=k(c+1)*(h-g),n=i*i,o=n*i;return Math.exp(d(c)+(o-2*n+i)*l+j*(h-g)*(-2*o+3*n)+(o-n)*m)-.02},al=B.map(a=>a.slice(1,5).map(a=>{let b=new c.Es;return b.setStyle(a,c.Rg),new c.Es(b.r*b.r,b.g*b.g,b.b*b.b)})),am=new c.cE,an=new c.cE;return{maps:F,scenes:[M,ai,aj],camera:N,lights:()=>W.map(a=>(am.set(a.x,a.y-.25,a.z+.5).project(N),{x:.5*am.x+.5,y:.5-.5*am.y})),render(a,b){let{age:c,w:d,h:f}=b,g=d/f<.8,h=Math.round(d*b.quality),i=Math.round(f*b.quality);(ad.width!==h||ad.height!==i)&&(ad.setSize(h,i),ae.setSize(Math.ceil(h/3),Math.ceil(i/3)));let j=Math.max(0,ak(c,1)),k=(0,e.C)(c,1.4,3),l=ak(c,2)*(g?1.12+.62*k:1),m=-.22+.12*c+.05*b.mouse.x;an.set(0,ak(c,4),0),N.position.set(Math.sin(m)*l,Math.max(.05,ak(c,3)*(1+.08*b.mouse.y)),Math.cos(m)*l),N.aspect=d/f,N.near=Math.max(.03,.02*l),N.far=400,N.lookAt(an),N.updateProjectionMatrix(),N.projectionMatrix.elements[8]=g?0:-.36+.05*(0,e.C)(c,2.6,4),N.projectionMatrix.elements[9]=g?-.3:0,N.projectionMatrixInverse.copy(N.projectionMatrix).invert(),N.updateMatrixWorld();let n=C(B,c),o=B[n],p=B[n+1],q=(0,e.C)(c,o[0],p[0]),r=a=>o[a]+(p[a]-o[a])*q;[K.uTop,K.uAir,K.uSoft,K.uSunColour].forEach((a,b)=>a.value.copy(al[n][b]).lerp(al[n+1][b],q)),K.uSoft.value.multiplyScalar(1.5),K.uSunColour.value.multiplyScalar(1.7);let s=r(5)*(g?.45:1)-m;K.uSun.value.set(Math.sin(s),r(6),-Math.cos(s)).normalize(),K.uNight.value=r(7),K.uRain.value=r(8),K.uTime.value=b.time%900,K.uGrown.value=j,K.uCrown.value=.46*j,K.uEye.value.copy(N.position),K.uBack.value.copy(N.matrixWorld).multiply(N.projectionMatrixInverse),K.uSeed.value=(1.05+.22*Math.sin(1.7*b.time))*(1-(0,e.C)(c,.45,1)),K.uSoftness.value=4.4*(1-(0,e.C)(c,1.05,1.8)),K.uSpan.value=.7*l,K.uScale.value=i/2/Math.tan(N.fov*Math.PI/360),K.uLit.value=1.2*(0,e.C)(c,4.35,4.9),K.uFall.value=(0,e.C)(c,3.7,4),ac.visible=c>3.7;let t=(0,e.C)(c,.1,.7);S.position.y=.006-.022*t,S.scale.set(.0135,.022,.013).multiplyScalar(1-.3*t),S.visible=c<1.4,K.uShade.value=b.shade,K.uClear.value=g?1/(1.12+.62*k):1,K.uScreen.value.set(d,f),K.uText.value.x=+!g,am.copy(K.uSun.value).multiplyScalar(300).add(N.position).project(N),ag.value.set(.5*am.x+.5,.5*am.y+.5),a.setRenderTarget(ad),a.render(M,N),a.setRenderTarget(ae),a.render(ai,af),a.setRenderTarget(null),a.render(aj,af)},dispose(){ad.dispose(),ae.dispose()}}}(O,K.length),async function(a){let[b,d,j,k,l]=await Promise.all([a("earth/day",!1),a("earth/night",!1),a("earth/clouds",!1),a("earth/lanka-day",!1),a("earth/lanka-night",!1)]),m=new c.P6,n=new c.zm(45,1,.05,2e3),o=(0,f.f)(2005),p=()=>(o()+o()+o()-1.5)/1.5,q={transparent:!0,depthWrite:!1,blending:c.tq},r={uBurst:{value:0},uForm:{value:0},uFade:{value:0},uTime:{value:0},uPx:{value:900}},s=new Float32Array(186e3),t=new Float32Array(186e3),u=new Float32Array(186e3),v=new Float32Array(186e3),w=["#ffd9a0","#fff4e2","#a9c4ff","#c3a4ff","#ff9fb0","#7fb4ff"].map(a=>new c.Es(a));for(let a=0;a<62e3;a++){let b=a<420,c=6.283*o(),d=2*o()-1,e=Math.sqrt(1-d*d),f=.25+o()**.6*.95;s.set([Math.cos(c)*e*f*11,d*f*11,Math.sin(c)*e*f*11],3*a);let g=!b&&.24>o(),h=g?2.3*Math.abs(p()):.9+o()**.8*9.4,i=g?6.283*o():1.5708*Math.floor(4*o())+(.7>o()?0:.6)+2.35*Math.log(h+.6)+p()*(.2+.32/h),j=g?1.1*p()*Math.exp(-(.7*h)):.22*p();t.set([Math.cos(i)*h+.25*p(),j,Math.sin(i)*h+.25*p()],3*a);let k=w[g?Math.floor(2*o()):h<3.5?1+Math.floor(3*o()):2+Math.floor(4*o())];u.set([k.r,k.g,k.b],3*a),v.set([b?.9+1.7*o():.017+o()**6*.1,+!!b,o()],3*a)}let x=new c.ld;x.setAttribute("position",new c.f5(t,3)),x.setAttribute("burst",new c.f5(s,3)),x.setAttribute("hue",new c.f5(u,3)),x.setAttribute("kind",new c.f5(v,3));let y=new c.sy(x,new c.Zg({...q,depthTest:!1,uniforms:r,fragmentShader:i,vertexShader:`
      attribute vec3 burst, hue, kind; uniform float uBurst, uForm, uFade, uTime, uPx; varying vec3 vHue; varying float vLight, vSoft;
      void main() {
        float own = clamp(uForm * 1.5 - kind.z * .5, 0., 1.); own = own * own * (3. - 2. * own);
        vec3 out1 = burst * (1. - exp(-uBurst * 3.2));
        out1 += sin(burst.yzx * 1.3 + uTime * .3 + kind.z * 6.) * .35 * uBurst;
        // Matter swirls as it gathers
        float spin = (1. - own) * 2.4 + uTime * .03;
        vec3 p = mix(out1, position, own);
        p.xz = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * p.xz;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        float far = max(.2, -mv.z);
        float size = kind.x * uPx * 1.2 / far;
        float hot = exp(-uBurst * 3.);
        vSoft = kind.y;
        vHue = mix(hue, vec3(1., .86, .66), hot);
        vLight = kind.y > .5 ? .05 * (.5 + uForm) * smoothstep(.05, .4, uBurst) : (.5 + .5 * sin(uTime * (1. + kind.z * 3.) + kind.z * 40.) * .4) * min(1., size / 1.4) * .95;
        vLight *= uFade * smoothstep(.2, 3., -mv.z);
        gl_PointSize = clamp(size, 1.3, kind.y > .5 ? 340. : 26.);
        gl_Position = projectionMatrix * mv;
      }`}));y.frustumCulled=!1,y.renderOrder=1,m.add(y);let z=new Float32Array(9600),A=new Float32Array(9600);for(let a=0;a<3200;a++){let b=6.283*o(),c=2*o()-1,d=Math.sqrt(1-c*c);z.set([Math.cos(b)*d*900,900*c,Math.sin(b)*d*900],3*a),A.set([1.3+o()**6*3.2,.4+o()**2*.6,o()],3*a)}let B=new c.ld;B.setAttribute("position",new c.f5(z,3)),B.setAttribute("look",new c.f5(A,3));let C=new c.sy(B,new c.Zg({...q,uniforms:{...r,uShow:{value:0}},fragmentShader:i,vertexShader:`attribute vec3 look; uniform float uShow, uPx, uTime; varying vec3 vHue; varying float vLight, vSoft;
      void main() { vSoft = 0.; vHue = mix(vec3(.75, .84, 1.), vec3(1., .88, .74), look.z); vLight = uShow * look.y * (.8 + .2 * sin(uTime * 2. + look.z * 50.)); gl_PointSize = look.x * uPx / 620.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`}));C.frustumCulled=!1,m.add(C);let D=()=>{let a=new c.kE(new c.CQ(2,2),new c.Zg({...q,depthTest:!1,uniforms:{uHue:{value:new c.Es},uLight:{value:0},uSpikes:{value:0}},vertexShader:"varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",fragmentShader:`varying vec2 vAt; uniform vec3 uHue; uniform float uLight, uSpikes;
        void main() {
          float d = length(vAt), edge = smoothstep(1., .3, d);
          float a = (.022 / (d * d + .012) * .55 + .16 * pow(max(0., 1. - d), 3.)) * edge;
          vec2 k = abs(vAt);
          a += uSpikes * edge * (exp(-k.y * 90.) * exp(-k.x * 5.) + exp(-k.x * 90.) * exp(-k.y * 5.)) * .8;
          vec3 c = uHue * a * uLight; gl_FragColor = vec4(c + max(0., a * uLight - .8) * .6, 1.);
        }`}));return a.renderOrder=3,m.add(a),a},E=D(),F=D(),G=D(),H=(a,b,c,d,e=0)=>{a.visible=b>.003,a.scale.setScalar(c),a.material.uniforms.uLight.value=b,a.material.uniforms.uSpikes.value=e,d&&a.material.uniforms.uHue.value.set(d)},I=new c.cE(Math.cos(7.87*g)*Math.sin(80.77*g),Math.sin(7.87*g),Math.cos(7.87*g)*Math.cos(80.77*g)),J={uDay:{value:b},uNight:{value:d},uClouds:{value:j},uDay2:{value:k},uNight2:{value:l},uSun:{value:new c.cE(-1,.32,-.1).normalize()},uPlace:{value:I},uGlow:{value:0},uRing:{value:0},uTime:r.uTime},K=new c.C9,L=new c.kE(new c.Gu(1,160,100),new c.Zg({uniforms:J,vertexShader:"varying vec3 vAt, vN, vEye; void main() { vAt = position; vN = normalize(normalMatrix * position); vec4 mv = modelViewMatrix * vec4(position, 1.); vEye = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",fragmentShader:`
      varying vec3 vAt, vN, vEye; uniform sampler2D uDay, uNight, uClouds, uDay2, uNight2; uniform vec3 uSun, uPlace; uniform float uGlow, uRing, uTime;
      void main() {
        vec3 d = normalize(vAt), n = normalize(vN);
        vec2 deg = vec2(atan(d.x, d.z), asin(clamp(d.y, -1., 1.))) * 57.29578;
        vec2 at = deg / vec2(360., 180.) + .5;
        vec3 land = texture2D(uDay, at).rgb, lamps = texture2D(uNight, at).rgb;
        vec2 near = (deg - vec2(80.77, 7.87)) / 24.0 + .5, rim = smoothstep(.5, .38, abs(near - .5));
        float close = rim.x * rim.y;
        vec2 inside = clamp(near, 0., 1.);
        land = mix(land, texture2D(uDay2, inside).rgb, close);
        lamps = mix(lamps, texture2D(uNight2, inside).rgb, close);
        float cloud = texture2D(uClouds, at + vec2(uTime * .0006, 0.)).r;
        float sun = dot(n, uSun), lit = smoothstep(-.12, .4, sun);
        float water = smoothstep(.02, .16, land.b - land.r) * (1. - cloud);
        vec3 sunny = mix(land * 1.25, vec3(1.02), cloud * .92) * (.12 + 1.05 * max(0., sun));
        sunny *= mix(vec3(1.25, .72, .5), vec3(1.), smoothstep(0., .35, sun));
        sunny += vec3(1., .86, .65) * water * pow(max(0., dot(reflect(-uSun, n), vEye)), 24.) * .55;
        // Moonlight, so that the coast can be seen at night
        vec3 dark = mix(land * vec3(.24, .34, .56) * 1.15, vec3(.10, .13, .2), cloud * .6) * (.35 + .65 * max(0., dot(n, vEye)));
        dark += pow(max(lamps - .1, 0.), vec3(1.15)) * vec3(1.35, 1.05, .72) * 1.25 * (1. - cloud * .75);
        vec3 c = mix(dark, sunny, lit);
        // Air at the edge
        float edge = pow(1. - max(0., dot(n, vEye)), 3.2);
        c += vec3(.22, .48, 1.) * edge * (.18 + 1.1 * smoothstep(-.35, .5, sun));
        // The falling star lights the island and sends out rings
        float apart = acos(clamp(dot(d, uPlace), -1., 1.));
        c += (land * 3.2 + .07) * vec3(1., .82, .52) * uGlow * exp(-apart * apart * 60.);
        c += vec3(1., .9, .66) * uGlow * exp(-apart * 160.) * .7;
        for (float i = 0.; i < 3.; i++) {
          float r = uRing * .75 - i * .085;
          if (r > 0.) c += mix(vec3(.83, .94, .36), vec3(1., .8, .5), i * .5) * exp(-pow((apart - r) / (.004 + r * .02), 2.)) * .8 * (1. - uRing) * exp(-r * 2.);
        }
        gl_FragColor = vec4(c, 1.);
      }`})),M=new c.kE(new c.Gu(1.045,96,64),new c.Zg({...q,side:c.tw,uniforms:J,vertexShader:"varying vec3 vN, vEye; void main() { vN = normalize(normalMatrix * position); vec4 mv = modelViewMatrix * vec4(position, 1.); vEye = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",fragmentShader:"varying vec3 vN, vEye; uniform vec3 uSun; void main() { float a = pow(clamp(-dot(vN, vEye) * 2.9, 0., 1.), 2.4); gl_FragColor = vec4(vec3(.25, .52, 1.) * a * (.14 + .95 * smoothstep(-.5, .6, dot(vN, uSun))), 1.); }"}));K.add(L,M),L.renderOrder=M.renderOrder=2,m.add(K);let N=new Float32Array(4500),O=new Float32Array(4500);for(let a=0;a<1500;a++)O.set([o()**1.7,p(),p()],3*a);let P=new c.ld;P.setAttribute("position",new c.f5(N,3)),P.setAttribute("seed",new c.f5(O,3));let Q={uA:{value:new c.cE},uB:{value:new c.cE},uC:{value:new c.cE},uGo:{value:0},uLight:{value:0}},R=new c.sy(P,new c.Zg({...q,depthTest:!1,uniforms:{...r,...Q},fragmentShader:i,vertexShader:`attribute vec3 seed; uniform vec3 uA, uB, uC; uniform float uGo, uLight, uPx, uTime; varying vec3 vHue; varying float vLight, vSoft;
      void main() {
        float k = uGo - seed.x * .62 * min(1., uGo * 1.6), wide = .003 + seed.x * .055, m = 1. - k;
        vec3 p = uA * m * m + uB * 2. * m * k + uC * k * k;
        p += vec3(seed.yz, seed.y * seed.z) * wide * (1. + .3 * sin(uTime * 5. + seed.y * 30.));
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        vSoft = 1.; vHue = mix(vec3(1., .93, .78), mix(vec3(1., .55, .25), vec3(.55, .6, 1.), smoothstep(.4, 1., seed.x)), smoothstep(0., .45, seed.x));
        vLight = uLight * pow(1. - seed.x, 1.6) * .5 * step(0., k);
        gl_PointSize = max(1.5, (.045 * (1. - seed.x * .75)) * uPx * 1.2 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`}));R.frustumCulled=!1,R.renderOrder=4,m.add(R);let S=new c.cE,T=new c.cE,U=new c.cE;return{scene:m,camera:n,pose:(a,b,c,d,f)=>{let i=c>b;n.aspect!==b/c&&(n.aspect=b/c,n.updateProjectionMatrix()),r.uTime.value=d,r.uPx.value=c*f;let j=(0,e.O)((a-.035)/.2),k=(0,e.O)((a-.15)/.21),l=(0,e.C)(a,.36,.56);r.uBurst.value=j,r.uForm.value=k,r.uFade.value=(.35+.65*(0,e.C)(a,.03,.1))*(1-(0,e.C)(a,.47,.57)),y.visible=a<.58,y.position.set(-3.2*l,h(0,1.6,l),h(i?-34:-21,-1.5,l*l)),y.rotation.set(h(.5,1.02,k)-.35*l,2.2*a,h(0,.3,k));let m=Math.exp(-(((j-.09)/.1)**2));H(E,(.8+.2*Math.sin(3*d)-.62*(0,e.C)(j,.1,.35)+1.1*m+.35*k)*(1-(0,e.C)(a,.4,.5)),h(.9,8,(0,e.O)(4*j))+13*m,"#ffdcae"),E.position.copy(y.position),C.material.uniforms.uShow.value=(0,e.C)(a,.16,.4),C.rotation.set(.25*a,-.5*a,0);let o=i?4.6:2.85,p=(0,e.O)((a-.765-.015)/(.94-.765)),q=1+(Math.exp(h(Math.log(420),Math.log(o),1-(1-(0,e.O)((a-.44)/.21))**2))-1)*(1-.9*(0,e.C)(p,0,.86));K.visible=a>.44,K.position.set(0,0,-q);let s=1-(0,e.C)(a,.46,.72);K.rotation.set((7.87+9*(1-(0,e.C)(p,0,.7)))*g,-80.77*g-1.7*s,0),K.updateMatrixWorld(),S.copy(I).applyMatrix4(K.matrixWorld),H(F,.55*(0,e.C)(a,.44,.49)*(1-(0,e.C)(a,.48,.525)),.06*q,"#8fc0ff"),F.position.copy(K.position);let t=(0,e.O)((a-.6)/(.765-.6))**1.35,u=(0,e.O)((a-.765)/.1);T.set(i?1.5:2.7,i?2.6:1.75,-(.5*o)),U.set(i?.7:1.15,i?1.15:.85,-(.52*o)),Q.uA.value.copy(T),Q.uB.value.copy(U),Q.uC.value.copy(S),Q.uGo.value=t,Q.uLight.value=(0,e.C)(a,.6,.63)*(1-(0,e.C)(u,0,.55)),R.visible=Q.uLight.value>.003;let v=1-t;G.position.set(0,0,0).addScaledVector(T,v*v).addScaledVector(U,2*v*t).addScaledVector(S,t*t);let w=Math.exp(-(((a-.765-.006)/.014)**2));H(G,(0,e.C)(a,.6,.625)*(.75+1.6*w-.3*(0,e.C)(u,.2,1)),(.34+.6*w)*(1-.8*(0,e.C)(u,.1,1)),"#ffe2b0",.9),J.uGlow.value=(0,e.C)(t,.55,1)**2*(.55+.5*w),J.uRing.value=u},maps:[b,d,j,k,l]}}(O)]),R=[...P.maps,...Q.maps];if(E())return R.forEach(a=>a.dispose()),()=>{};let S=new d.T({antialias:!0,powerPreference:"high-performance"});S.debug.checkShaderErrors=!1;let T=S.domElement;T.setAttribute("aria-hidden","true");let U=document.createElement("div");U.className="journey-flash",D.prepend(T,U);let V={x:0,y:0},W={x:0,y:0},X=a=>{"mouse"===a.pointerType&&(V.x=a.clientX/window.innerWidth*2-1,V.y=1-a.clientY/window.innerHeight*2)};window.addEventListener("pointermove",X,{passive:!0});let Y=null,Z=0,$=0,_=0,aa=Math.min(devicePixelRatio,1.5),ab=0,ac=!1,ad=!1,ae=new c.wq,af=F.length-1,ag=b=>{let c=D.clientWidth,d=D.clientHeight;if(!c||!d)return;S.getSize(ae),(ae.x!==c||ae.y!==d||S.getPixelRatio()!==aa)&&(S.setPixelRatio(aa),S.setSize(c,d,!1));let f=a.getBoundingClientRect(),g=(0,e.O)(-f.top/Math.max(1,f.height-d))*(L+M);ac=null!==Y&&6e-4>Math.abs(g-Y),Y=null===Y?g:Y+(g-Y)*(1-Math.exp(-(6*b))),_+=b;let h=(0,e.O)(Y/L);if(U.style.opacity=(h<.94?(0,e.C)(h,.893,.94-.006):1-(0,e.C)(h,.944,1)).toFixed(3),I&&(I.style.opacity=(0,e.j)(h,.77,.795,.9,.92).toFixed(3)),h<.94){for(let a of[...F,...G,...K,H,J])a.style.opacity="0";Q.pose(h,c,d,_,aa),S.render(Q.scene,Q.camera);return}let i=-.6+(F.length+.55)*(0,e.O)((Y-L)/M),j=Math.floor(i),k=i-j,l=j>=af?i:j+.4*k+.6*(0,e.C)(k,0,1),m=l<=0?l:l<=af?l/Math.max(1,af)*4:4+(0,e.C)(l,af+.25,af+.8);W.x+=(V.x-W.x)*(1-Math.exp(-(2.5*b))),W.y+=(V.y-W.y)*(1-Math.exp(-(2.5*b)));let n=0;F.forEach((a,b)=>{let c=b-l,f=1-(0,e.C)(Math.abs(c),.17,.3);n=Math.max(n,f),a.style.opacity=f.toFixed(3),a.style.transform=`translateY(${(c*d*.16).toFixed(1)}px)`});let o=(0,e.C)(l,af+.55,af+.8);if(G.forEach(a=>{let b=Number(a.dataset.at)-l,c=1-(0,e.C)(Math.abs(b),.05,.1);n=Math.max(n,.7*c),a.style.opacity=c.toFixed(3),a.style.transform=`translateY(${(b*d*.5).toFixed(1)}px)`}),H.style.opacity=((0,e.C)(h,.97,1)*(1-(0,e.C)(i,-.34,-.2))).toFixed(3),J.style.opacity=o.toFixed(3),J.style.transform=`translateY(${((1-o)*5).toFixed(2)}svh)`,P.render(S,{age:m,w:c,h:d,time:_,quality:aa,mouse:W,shade:.6*Math.max(n,o)}),o>0||ad){let a=P.lights().map(a=>({x:Math.min(c-52,Math.max(52,a.x*c)),y:a.y*d}));a.forEach((b,c)=>{for(let d of a.slice(0,c))110>Math.abs(d.x-b.x)&&30>Math.abs(d.y-b.y)&&(b.y=d.y+30)}),a.forEach((a,b)=>{let c=K[b];c.style.opacity=(0,e.C)(l,af+.6+.025*b,af+.72+.025*b).toFixed(3),c.style.transform=`translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`})}ad=o>0},ah=a=>{Z=requestAnimationFrame(ah);let b=a-$;$=a,ag(Math.min(b/1e3,.05)),b<200&&(ab=Math.max(0,ab+(b>21?1:-.4))),ab>24&&aa>.6&&!ac&&(aa*=.84,ab=0)},ai=new IntersectionObserver(a=>{let b=a.at(-1);cancelAnimationFrame(Z),b.isIntersecting&&($=performance.now(),Z=requestAnimationFrame(ah))},{rootMargin:"10%"}),aj=()=>{for(let a of(cancelAnimationFrame(Z),ai.disconnect(),window.removeEventListener("pointermove",X),[...P.scenes,Q.scene]))a.traverse(a=>{if(a instanceof c.kE||a instanceof c.sy||a instanceof c.a1)for(let b of(a.geometry.dispose(),[a.material].flat()))b.dispose()});for(let a of(R.forEach(a=>a.dispose()),P.dispose(),S.dispose(),S.forceContextLoss(),T.remove(),U.remove(),delete D.dataset.ready,[...F,...G,H,J,...K,I]))for(let b of["opacity","transform"])a?.style.removeProperty(b)};return(R.forEach(a=>S.initTexture(a)),await Promise.all([...P.scenes,Q.scene].map(a=>S.compileAsync(a,P.camera))),E())?(aj(),()=>{}):(P.render(S,{age:4,w:64,h:64,time:0,quality:1,mouse:V,shade:0}),ag(0),ai.observe(a),D.dataset.ready="",aj)}],52344)}]);