(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,41782,a=>{"use strict";var b=a.i(11106);let c=`#version 300 es
in vec2 at; out vec2 uv; void main() { uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }`,d=`#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D one, two;
uniform vec2 screen, sizeOne, sizeTwo, look;
uniform float time, mixing, fromAge, toAge, hasOne, hasTwo, stars, ember, veil, side, warm;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
float mist(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }
vec3 photo(sampler2D t, vec2 size, float age, vec2 pull) {
  // Fills the screen, and moves closer very slowly
  vec2 k = vec2(min(1.0, (screen.x / screen.y) / (size.x / size.y)), min(1.0, (size.x / size.y) / (screen.x / screen.y)));
  vec2 p = (uv - 0.5) * k / (1.05 + age * 0.09) + 0.5 + look * 0.008 + pull;
  return pow(texture(t, clamp(p, 0.001, 0.999)).rgb, vec3(2.2));
}
void main() {
  vec2 p = (uv - 0.5) * vec2(screen.x / screen.y, 1.0);
  vec2 flow = vec2(time * 0.018, time * 0.006);
  float m = mist(p * 2.1 + flow + mist(p * 1.7 - flow) * 0.9);
  float edge = mixing * 1.5 - 0.25;
  float turned = smoothstep(edge + 0.22, edge - 0.22, m * 0.75 + (0.5 - uv.y) * 0.22 + 0.11);
  turned = mixing <= 0.0 ? 0.0 : mixing >= 1.0 ? 1.0 : turned;
  float between = turned * (1.0 - turned) * 4.0;
  vec2 pull = (vec2(m, mist(p * 2.0 + 9.0)) - 0.5) * between * 0.05;
  vec3 a = hasOne > 0.5 ? photo(one, sizeOne, fromAge, pull) : vec3(0.0), b = hasTwo > 0.5 ? photo(two, sizeTwo, toAge, pull) : vec3(0.0);
  vec3 c = mix(a, b, turned);
  float bright = dot(c, vec3(0.3, 0.6, 0.1));
  // Mist lies low and takes its light from the picture
  float low = smoothstep(0.62, 0.0, uv.y) * smoothstep(0.42, 0.8, mist(p * vec2(1.3, 2.6) + flow * 2.2));
  vec3 air = mix(textureLod(one, vec2(0.5, 0.62), 7.0).rgb * hasOne, textureLod(two, vec2(0.5, 0.62), 7.0).rgb * hasTwo, turned);
  air *= air;
  c = mix(c, air, low * 0.34 * veil) + between * air * 0.3;
  // Behind the words it is always a little darker
  vec2 words = (p + vec2(side * (screen.x > screen.y ? 0.42 : 0.0), side * (screen.x > screen.y ? 0.0 : 0.26))) * vec2(0.62, 1.4);
  c *= mix(1.0, 0.4, exp(-dot(words, words) * 2.2));
  // One warm light that breathes, like someone in the room
  float beat = 0.82 + 0.18 * sin(time * 1.15);
  vec2 q = p - vec2(0.0, -0.10) - look * 0.03;
  q *= mix(1.9, 1.15, smoothstep(0.5, 1.4, screen.x / screen.y));
  float glow = exp(-dot(q, q) * (5.5 - warm * 3.6) / beat) * 0.075 + exp(-dot(q, q) * 1.6) * 0.009;
  c += vec3(1.0, 0.42, 0.13) * glow * ember * (0.75 + 0.5 * m) * (1.0 + warm * 2.6);
  // Fireflies
  for (int i = 0; i < 26; i++) {
    float n = float(i), near = 0.4 + hash(vec2(n, 3.1));
    vec2 at = vec2(hash(vec2(n, 1.7)), hash(vec2(n, 8.3)));
    at.x += sin(time * (0.05 + near * 0.05) + n * 2.4) * 0.09 + look.x * 0.02 * near;
    at.y = fract(at.y * 0.9 + time * 0.006 * near + sin(time * 0.21 + n) * 0.03);
    vec2 d = (uv - at) * vec2(screen.x / screen.y, 1.0);
    float r = 0.0014 * near, life = pow(max(0.0, sin(time * (0.4 + near * 0.35) + n * 1.9)), 3.0);
    c += vec3(1.0, 0.72, 0.30) * life * (exp(-dot(d, d) / (r * r)) * 1.1 + 0.000022 * near / (dot(d, d) + 0.0004)) * (1.0 - stars * 0.8) * smoothstep(0.0, 0.12, at.y) * smoothstep(1.0, 0.8, at.y);
  }
  // Real stars twinkle a little
  c *= 1.0 + stars * smoothstep(0.10, 0.45, bright) * 0.28 * sin(time * 2.3 + hash(floor(uv * screen / 14.0)) * 6.28);
  c *= 1.0 - 0.55 * smoothstep(0.45, 1.15, length(p * vec2(0.8, 1.05)));
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  color = vec4(c + (hash(gl_FragCoord.xy + fract(time) * 71.0) - 0.5) * 0.035, 1.0);
}`;a.s(["mount",0,function(a,{film:e,photos:f,sides:g,onReady:h,onFail:i}){let j=document.createElement("canvas"),k=j.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1});if(!k)throw Error("No 3D");let l=k.createProgram();for(let[a,b]of[[k.VERTEX_SHADER,c],[k.FRAGMENT_SHADER,d]]){let c=k.createShader(a);if(k.shaderSource(c,b),k.compileShader(c),!k.getShaderParameter(c,k.COMPILE_STATUS))throw Error(k.getShaderInfoLog(c)??"Shader failed");k.attachShader(l,c)}k.linkProgram(l),k.useProgram(l),k.bindBuffer(k.ARRAY_BUFFER,k.createBuffer()),k.bufferData(k.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),k.STATIC_DRAW);let m=k.getAttribLocation(l,"at");k.enableVertexAttribArray(m),k.vertexAttribPointer(m,2,k.FLOAT,!1,0,0);let n=new Map,o=a=>n.get(a)??n.set(a,k.getUniformLocation(l,a)).get(a),p=(a,...b)=>b.length>1?k.uniform2f(o(a),b[0],b[1]):k.uniform1f(o(a),b[0]);k.uniform1i(o("one"),0),k.uniform1i(o("two"),1),a.append(j);let q=!1,r=!1,s=0,t=!0,u=0,v=0,w=1.5,x=0,y=0,z=new Map,A=a.clientWidth/a.clientHeight<.8?"m":"w",B=a=>{if(!a)return null;let c=z.get(a);return c||(c={texture:k.createTexture(),w:16,h:9,ready:!1},z.set(a,c),k.activeTexture(k.TEXTURE2),k.bindTexture(k.TEXTURE_2D,c.texture),k.texImage2D(k.TEXTURE_2D,0,k.RGBA,1,1,0,k.RGBA,k.UNSIGNED_BYTE,new Uint8Array([0,0,0,255])),fetch((0,b.x)(`/must-read/${a}-${A}.webp`)).then(a=>a.ok?a.blob():Promise.reject()).then(a=>createImageBitmap(a,{imageOrientation:"flipY"})).then(a=>{q||(k.activeTexture(k.TEXTURE2),k.bindTexture(k.TEXTURE_2D,c.texture),k.texImage2D(k.TEXTURE_2D,0,k.RGBA,k.RGBA,k.UNSIGNED_BYTE,a),k.texParameteri(k.TEXTURE_2D,k.TEXTURE_MIN_FILTER,k.LINEAR_MIPMAP_LINEAR),k.texParameteri(k.TEXTURE_2D,k.TEXTURE_WRAP_S,k.CLAMP_TO_EDGE),k.texParameteri(k.TEXTURE_2D,k.TEXTURE_WRAP_T,k.CLAMP_TO_EDGE),k.generateMipmap(k.TEXTURE_2D),Object.assign(c,{w:a.width,h:a.height,ready:!0}),a.close())}).catch(()=>!q&&i())),c},C={x:0,y:0},D={x:0,y:0},E=a=>{"mouse"===a.pointerType&&(C.x=a.clientX/window.innerWidth*2-1,C.y=1-a.clientY/window.innerHeight*2)};window.addEventListener("pointermove",E,{passive:!0});let F=e.at,G=0,H=a=>"stars"===f[a]||"milky"===f[a],I=b=>{s=requestAnimationFrame(I);let c=v?(b-v)/1e3:.016,d=Math.min(c,.05);v=b,u+=d,F+=(e.at-F)*(1-Math.exp(-(7*d))),5e-4>Math.abs(e.at-F)&&(F=e.at),D.x+=(C.x-D.x)*(1-Math.exp(-(2*d))),D.y+=(C.y-D.y)*(1-Math.exp(-(2*d)));let[i,l]=[a.clientWidth,a.clientHeight].map(a=>Math.round(a*Math.min(devicePixelRatio,w)));if(!i||!l)return;(j.width!==i||j.height!==l)&&([j.width,j.height]=[i,l]);let m=Math.min(Math.floor(F),f.length-1),n=Math.min(m+1,f.length-1),o=F-m,q=B(f[m]),t=B(f[n]);r&&B(f[Math.min(m+2,f.length-1)]),[q,t].forEach((a,b)=>{k.activeTexture(k.TEXTURE0+b),k.bindTexture(k.TEXTURE_2D,a?.texture??null)});let z=a=>(a(m)?1-o:0)+(a(n)?o:0);p("screen",i,l),p("time",u),p("look",D.x,D.y),p("mixing",f[m]===f[n]?0:o),p("sizeOne",q?.w??1,q?.h??1),p("sizeTwo",t?.w??1,t?.h??1),p("hasOne",+!!q?.ready),p("hasTwo",+!!t?.ready),p("fromAge",f[m]===f[n]?o:m>0&&f[m]===f[m-1]?1+o:o+.5),p("toAge",.5*o),p("ember",z(a=>null===f[a])),p("warm",G+=(!!e.held-G)*(1-Math.exp(-d*(e.held?1.6:.7)))),p("side",z(a=>g[a])),p("veil",1-z(H)),p("stars",z(H)),k.viewport(0,0,i,l),k.drawArrays(k.TRIANGLES,0,3),!r&&(q?.ready??!0)&&(r=!0,h()),c>.1||(x+=c,++y<60||(x/y>.022&&w>.6&&(w=.75*Math.min(w,devicePixelRatio)),x=y=0))},J=()=>{let a=t&&!document.hidden&&!q;a&&!s?(v=0,s=requestAnimationFrame(I)):!a&&s&&(cancelAnimationFrame(s),s=0)},K=new IntersectionObserver(a=>{t=a.at(-1).isIntersecting,J()});K.observe(a),document.addEventListener("visibilitychange",J);let L=()=>!q&&i();return j.addEventListener("webglcontextlost",L),J(),()=>{q=!0,J(),K.disconnect(),document.removeEventListener("visibilitychange",J),window.removeEventListener("pointermove",E),j.removeEventListener("webglcontextlost",L),k.getExtension("WEBGL_lose_context")?.loseContext(),j.remove()}}])}]);