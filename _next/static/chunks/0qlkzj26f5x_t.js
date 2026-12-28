(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,2392,a=>{"use strict";var b=a.i(74689);let c=`#version 300 es
  in vec2 at;
  out vec2 uv;
  void main() { uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }
`,d=`#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform float aspect, dt, time;
  uniform vec2 texel;
  vec2 back(vec2 p, vec2 speed) { return p - dt * speed / vec2(aspect, 1.0); }
`,e=`${d}
  uniform sampler2D water, dye;
  uniform float swirl, weight;
  float turn(vec2 p) {
    return texture(water, p + vec2(texel.x, 0)).y - texture(water, p - vec2(texel.x, 0)).y
         - texture(water, p + vec2(0, texel.y)).x + texture(water, p - vec2(0, texel.y)).x;
  }
  void main() {
    vec2 v = texture(water, back(uv, texture(water, uv).xy)).xy * exp(-dt * 0.55);
    float c = turn(uv);
    vec2 edge = vec2(abs(turn(uv + vec2(0, texel.y))) - abs(turn(uv - vec2(0, texel.y))),
                     abs(turn(uv - vec2(texel.x, 0))) - abs(turn(uv + vec2(texel.x, 0))));
    v += edge / (length(edge) + 0.0005) * c * dt * 1.3;
    // Ink is heavier than water, so it sinks, and its underside breaks into fingers.
    vec3 load = texture(dye, uv).rgb;
    v.y -= dt * weight * min(max(load.r, max(load.g, load.b)), 1.6);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    v += dt * 0.022 * vec2(sin(p.y * 7.0 + time * 0.31) + sin(p.y * 3.1 - time * 0.17), sin(p.x * 5.3 - time * 0.23) + sin(p.x * 2.3 + time * 0.13));
    v += dt * swirl * 1.5 * vec2(-p.y, p.x) * exp(-dot(p, p) * 1.6);
    vec2 wall = smoothstep(vec2(0.0), texel * 5.0, uv) * smoothstep(vec2(0.0), texel * 5.0, 1.0 - uv);
    color = vec4(clamp(v * wall.x * wall.y, -3.0, 3.0), 0.0, 1.0);
  }
`,f=`${d}
  uniform sampler2D source;
  uniform vec2 point;
  uniform vec3 amount;
  uniform float size;
  void main() {
    vec2 p = (uv - point) * vec2(aspect, 1.0);
    color = vec4(texture(source, uv).rgb + amount * exp(-dot(p, p) / (size * size)), 1.0);
  }
`,g=`${d}
  uniform sampler2D water;
  void main() {
    color = vec4(0.5 * (texture(water, uv + vec2(texel.x, 0)).x - texture(water, uv - vec2(texel.x, 0)).x
                      + texture(water, uv + vec2(0, texel.y)).y - texture(water, uv - vec2(0, texel.y)).y), 0, 0, 1);
  }
`,h=`${d}
  uniform sampler2D press, spread;
  void main() {
    color = vec4((texture(press, uv + vec2(texel.x, 0)).x + texture(press, uv - vec2(texel.x, 0)).x
                + texture(press, uv + vec2(0, texel.y)).x + texture(press, uv - vec2(0, texel.y)).x - texture(spread, uv).x) * 0.25, 0, 0, 1);
  }
`,i=`${d}
  uniform sampler2D press, water;
  void main() {
    vec2 slope = 0.5 * vec2(texture(press, uv + vec2(texel.x, 0)).x - texture(press, uv - vec2(texel.x, 0)).x,
                            texture(press, uv + vec2(0, texel.y)).x - texture(press, uv - vec2(0, texel.y)).x);
    color = vec4(texture(water, uv).xy - slope, 0, 1);
  }
`,j=`${d}
  uniform sampler2D water, bent;
  void main() {
    vec2 v = texture(water, uv).xy;
    vec2 p = back(uv, v);
    // Smoothed with its surroundings, so letters bend and never tear.
    vec2 near = (texture(bent, p + vec2(texel.x, 0) * 1.5).xy + texture(bent, p - vec2(texel.x, 0) * 1.5).xy
               + texture(bent, p + vec2(0, texel.y) * 1.5).xy + texture(bent, p - vec2(0, texel.y) * 1.5).xy) * 0.25;
    vec2 b = mix(texture(bent, p).xy, near, 0.6) * exp(-dt * 1.7) + v * dt * 0.42;
    color = vec4(b * min(1.0, 0.05 / (length(b) + 0.0001)), 0, 1);
  }
`,k=`
  uniform sampler2D words, which, state;
  uniform float count, gather;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  /** The words form from the top left down, along an uneven front. */
  float formed(vec2 p) {
    float order = (1.0 - p.y) * 0.65 + p.x * 0.3 + noise(p * vec2(aspect, 1.0) * 4.0) * 0.35;
    return smoothstep(0.0, 1.0, (gather * 1.95 - order) / 0.65);
  }
  bool find(vec2 p, out vec4 now, out vec3 pigment) {
    float id = floor(texture(which, p).r * 255.0 + 0.5);
    if (id < 0.5 || id > count) return false;
    now = texelFetch(state, ivec2(int(id) - 1, 0), 0);
    pigment = texelFetch(state, ivec2(int(id) - 1, 1), 0).rgb;
    return true;
  }
`,l=`${d}
  uniform sampler2D water, dye, bent;
  uniform float fade;
  ${k}
  /** Speed between the grid points, without the creases that straight blending leaves in the ink */
  vec2 speed(vec2 p) {
    vec2 size = vec2(textureSize(water, 0)), at = p * size - 0.5, f = fract(at), i = floor(at);
    vec2 a = f * f, b = a * f;
    vec2 w0 = (1.0 - 3.0 * f + 3.0 * a - b) / 6.0, w1 = (4.0 - 6.0 * a + 3.0 * b) / 6.0, w3 = b / 6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 0.5 + w1 / g0) / size, h1 = (i + 1.5 + w3 / g1) / size;
    return (texture(water, h0).xy * g0.x + texture(water, vec2(h1.x, h0.y)).xy * g1.x) * g0.y
         + (texture(water, vec2(h0.x, h1.y)).xy * g0.x + texture(water, h1).xy * g1.x) * g1.y;
  }
  /** A sharp reading of the ink (Catmull-Rom). Plain blending would blur it a little every frame. */
  vec3 crisp(vec2 p) {
    vec2 size = vec2(textureSize(dye, 0)), at = p * size, mid = floor(at - 0.5) + 0.5, f = at - mid;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
    vec2 w = w1 + w2, a = (mid - 1.0) / size, b = (mid + w2 / w) / size, c = (mid + 2.0) / size;
    vec4 sum = vec4(texture(dye, b).rgb, 1.0) * w.x * w.y
      + vec4(texture(dye, vec2(b.x, a.y)).rgb, 1.0) * w.x * w0.y + vec4(texture(dye, vec2(b.x, c.y)).rgb, 1.0) * w.x * w3.y
      + vec4(texture(dye, vec2(a.x, b.y)).rgb, 1.0) * w0.x * w.y + vec4(texture(dye, vec2(c.x, b.y)).rgb, 1.0) * w3.x * w.y;
    // Never brighter or darker than the ink around it, which keeps rings from forming at edges.
    ivec2 i = ivec2(mid - 0.5), last = textureSize(dye, 0) - 1;
    vec3 q = texelFetch(dye, clamp(i, ivec2(0), last), 0).rgb, r = texelFetch(dye, clamp(i + ivec2(1, 0), ivec2(0), last), 0).rgb;
    vec3 s = texelFetch(dye, clamp(i + ivec2(0, 1), ivec2(0), last), 0).rgb, t = texelFetch(dye, clamp(i + 1, ivec2(0), last), 0).rgb;
    return clamp(sum.rgb / sum.a, min(min(q, r), min(s, t)), max(max(q, r), max(s, t)));
  }
  void main() {
    vec2 v = speed(uv);
    // Eddies too small for the grid, stronger where the water moves. They draw out fine threads.
    vec2 e = uv * vec2(aspect, 1.0) * 23.0;
    float lively = min(length(v), 0.5);
    v += lively * 0.11 * vec2(sin(e.y * 1.7 + time * 0.9 + sin(e.x * 1.3)) + 0.6 * sin(e.y * 3.9 - time * 1.3 + e.x), sin(e.x * 1.9 - time * 0.8 + sin(e.y * 1.1)) + 0.6 * sin(e.x * 4.3 + time * 1.1 - e.y));
    vec3 c = crisp(back(uv, v)) * exp(-dt * fade);
    vec2 p = uv - texture(bent, uv).xy / vec2(aspect, 1.0);
    vec4 now; vec3 pigment;
    float r = gather > 0.0 ? formed(uv) : 0.0;
    if (r > 0.0 && find(p, now, pigment)) c += textureLod(words, p, 1.5 + (1.0 - r) * 2.5).a * pigment * now.w * (r + r * (1.0 - r) * 9.0) * dt;
    color = vec4(min(c, vec3(4.0)), 1.0);
  }
`,m="const vec2 lamp = vec2(-0.5, 0.866);",n=`${d}
  uniform sampler2D dye;
  ${m}
  void main() {
    float blocked = 0.0, reach = 0.006;
    for (int i = 0; i < 12; i++) {
      vec3 d = texture(dye, uv + lamp * reach / vec2(aspect, 1.0)).rgb;
      float gap = reach * 0.3;
      blocked += min(max(d.r, max(d.g, d.b)), 2.0) * gap;
      reach += gap;
    }
    vec3 d = texture(dye, uv).rgb;
    float most = max(max(d.r, d.g), max(d.b, 0.0001));
    float light = exp(-blocked * 4.2);
    color = vec4(d / most * (1.0 - exp(-most * 1.4)) * (0.3 + 0.7 * light), light);
  }
`,o=`${d}
  uniform sampler2D dye, bent, lit;
  ${m}
  /** Thickness of the ink. It keeps rising in thick ink, so folds show there too. */
  float deep(vec2 p) { vec3 d = texture(dye, p).rgb; return log(1.0 + 1.6 * max(d.r, max(d.g, d.b))); }
  vec2 slope(float r) {
    vec2 e = vec2(r / aspect, r);
    return vec2(deep(uv + vec2(e.x, 0)) - deep(uv - vec2(e.x, 0)), deep(uv + vec2(0, e.y)) - deep(uv - vec2(0, e.y))) / (2.0 * r);
  }
  uniform float dim;
  ${k}
  void main() {
    // Ink as a lit cloud: thin ink lets light through, thick ink casts a shadow on itself.
    vec3 d = texture(dye, uv).rgb;
    float most = max(max(d.r, d.g), max(d.b, 0.0001));
    float cover = 1.0 - exp(-most * 1.7);
    vec3 hue = d / most;
    vec4 around = texture(lit, uv);
    vec3 normal = normalize(vec3(-slope(0.0016) * 0.010 - slope(0.007) * 0.022, 1.0));
    vec3 sun = normalize(vec3(lamp * 0.85, 0.62));
    float facing = clamp(dot(normal, sun) * 0.72 + 0.28, 0.0, 1.0);
    float light = around.a * facing;
    vec3 shadow = pow(hue, vec3(2.3)) * 0.2, bright = pow(hue, vec3(1.15)) * 1.06;
    vec3 cloud = mix(shadow, bright, smoothstep(0.02, 0.8, light)) * cover;
    cloud += bright * cover * (1.0 - cover) * 0.55 * around.a; // Light through the thin edges
    float shine = pow(max(dot(normal, normalize(sun + vec3(0, 0, 1))), 0.0), 42.0);
    cloud += mix(hue, vec3(1.0), 0.6) * shine * 0.3 * around.a * cover * smoothstep(0.02, 0.3, length(normal.xy));
    // A soft glow in the water around it
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 6; i++) { float t = float(i) * 1.047; glow += textureLod(lit, uv + vec2(cos(t) / aspect, sin(t)) * 0.03, 4.0).rgb; }
    cloud += glow / 6.0 * 0.13 * (1.0 - cover * 0.7);
    // Quieter behind the headline and the buttons
    cloud *= 1.0 - 0.62 * smoothstep(0.68, 0.78, uv.y) * smoothstep(0.75, 0.45, uv.x);
    vec2 q = (uv - vec2(0.5, 0.62)) * vec2(aspect * 0.7, 1.0);
    vec3 c = vec3(0.010, 0.022, 0.030) * exp(-dot(q, q) * 4.0) + cloud * mix(0.95, 0.5, formed(uv));

    // The letters: blurred and scattered at first, then gathering into shape
    vec2 p = uv - texture(bent, uv).xy / vec2(aspect, 1.0);
    vec4 now; vec3 pigment;
    float r = formed(uv);
    if (r > 0.001) {
      float loose = 1.0 - r;
      vec2 scatter = vec2(noise(uv * vec2(aspect, 1.0) * 7.0 + time * 0.12), noise(uv * vec2(aspect, 1.0) * 7.0 + 40.0 - time * 0.1)) - 0.5;
      p += scatter * loose * 0.11 / vec2(aspect, 1.0);
      if (find(p, now, pigment)) {
      // A sinking word must not uncover a slice of the one above it.
      float mine = texture(which, p).r;
      p.y += now.z;
      float letter = textureLod(words, p, loose * 4.5).a * smoothstep(0.0, 0.7, r) * step(abs(texture(which, p).r - mine), 0.002);
      vec3 tint = mix(pigment, vec3(1.0), 0.62 - 0.5 * clamp(now.y - 1.0, 0.0, 1.0));
      c = mix(c, tint, letter * min(now.y, 1.0));
      }
    }
    c *= smoothstep(0.0, 0.1, uv.y) * smoothstep(1.0, 0.93, uv.y) * dim;
    c = pow(max(c, 0.0), vec3(0.92));
    color = vec4(c + (hash(gl_FragCoord.xy + fract(time) * 61.0) - 0.5) * 0.022 * dim, 1.0);
  }
`;a.s(["mount",0,function(a,{film:d,words:k,pigments:m,onReady:p,onFail:q}){let r,s,t,u,v,w,x=600>Math.min(window.innerWidth,window.innerHeight),y=document.createElement("canvas"),z=y.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,powerPreference:"high-performance"});if(!z?.getExtension("EXT_color_buffer_float")&&!z?.getExtension("EXT_color_buffer_half_float"))throw Error("No fluid support");a.append(y);let A=(a,b)=>{let c=z.createShader(a);return z.shaderSource(c,b),z.compileShader(c),c},B=A(z.VERTEX_SHADER,c),C=a=>{let b=z.createProgram(),c=A(z.FRAGMENT_SHADER,a);if(z.attachShader(b,B),z.attachShader(b,c),z.bindAttribLocation(b,0,"at"),z.linkProgram(b),!z.getProgramParameter(b,z.LINK_STATUS))throw Error(z.getShaderInfoLog(c)||z.getProgramInfoLog(b)||"Shader failed");let d=new Map;for(let a=0;a<z.getProgramParameter(b,z.ACTIVE_UNIFORMS);a++){let c=z.getActiveUniform(b,a);d.set(c.name,{place:z.getUniformLocation(b,c.name),type:c.type})}return{id:b,uniforms:d}},D=C(e),E=C(f),F=C(g),G=C(h),H=C(i),I=C(j),J=C(l),K=C(n),L=C(o);z.bindBuffer(z.ARRAY_BUFFER,z.createBuffer()),z.bufferData(z.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),z.STATIC_DRAW),z.enableVertexAttribArray(0),z.vertexAttribPointer(0,2,z.FLOAT,!1,0,0);let M=(a,b=!1)=>{let c=z.createTexture();return z.bindTexture(z.TEXTURE_2D,c),z.texParameteri(z.TEXTURE_2D,z.TEXTURE_MIN_FILTER,b?z.LINEAR_MIPMAP_LINEAR:a),z.texParameteri(z.TEXTURE_2D,z.TEXTURE_MAG_FILTER,a),z.texParameteri(z.TEXTURE_2D,z.TEXTURE_WRAP_S,z.CLAMP_TO_EDGE),z.texParameteri(z.TEXTURE_2D,z.TEXTURE_WRAP_T,z.CLAMP_TO_EDGE),c},N=(a,b,c=!1)=>{let d=M(z.LINEAR,c);z.texImage2D(z.TEXTURE_2D,0,z.RGBA16F,a,b,0,z.RGBA,z.HALF_FLOAT,null),c&&z.generateMipmap(z.TEXTURE_2D);let e=z.createFramebuffer();if(z.bindFramebuffer(z.FRAMEBUFFER,e),z.framebufferTexture2D(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_2D,d,0),z.checkFramebufferStatus(z.FRAMEBUFFER)!==z.FRAMEBUFFER_COMPLETE)throw Error("No fluid support");return z.clearColor(0,0,0,1),z.clear(z.COLOR_BUFFER_BIT),{texture:d,frame:e,w:a,h:b}},O=(a,b)=>{let c={read:N(a,b),write:N(a,b),swap:()=>([c.read,c.write]=[c.write,c.read])};return c},P=a=>a&&(z.deleteTexture(a.texture),z.deleteFramebuffer(a.frame)),Q=1,R=.016,S=0,T=(a,b,c)=>{z.useProgram(a.id);let d=b?.w??y.width,e=b?.h??y.height,f=0,g={aspect:Q,dt:R,time:S,texel:[1/d,1/e],...c};for(let[b,{place:c,type:d}]of a.uniforms){let a=g[b];d===z.SAMPLER_2D?(z.activeTexture(z.TEXTURE0+f),z.bindTexture(z.TEXTURE_2D,a),z.uniform1i(c,f++)):d===z.FLOAT?z.uniform1f(c,a):d===z.FLOAT_VEC2?z.uniform2fv(c,a):z.uniform3fv(c,a)}z.bindFramebuffer(z.FRAMEBUFFER,b?.frame??null),z.viewport(0,0,d,e),z.drawArrays(z.TRIANGLES,0,3)},U=M(z.LINEAR,!0),V=M(z.NEAREST),W=M(z.NEAREST),X=new Float32Array(2*k.length*4),Y=m.map(a=>[1,3,5].map(b=>Math.pow(parseInt(a.slice(b,b+2),16)/255,1.25))),Z=k.map(()=>({x:.5,y:.5,w:.1})),$=k.map(()=>({level:1,sink:0}));k.forEach((a,b)=>X.set([...Y[a.group],1],(k.length+b)*4));let _=[{water:256,ink:1080,rounds:28,sharp:1.5},{water:224,ink:840,rounds:24,sharp:1.25},{water:176,ink:640,rounds:20,sharp:1},{water:112,ink:400,rounds:14,sharp:.8}],aa=x?-1:0,ab=x?{water:144,ink:640,rounds:18,sharp:2}:_[0],ac=0,ad=0,ae=(b=!1)=>{let c=a.clientWidth,d=a.clientHeight;if(!c||!d||!b&&c===ac&&d===ad)return;ac=c,ad=d,Q=c/d;let e=Math.min(window.devicePixelRatio,ab.sharp);y.width=Math.round(c*e),y.height=Math.round(d*e);let f=r,g=u,h=t;[s].forEach(a=>a&&(P(a.read),P(a.write))),P(v),P(w);let i=a=>Q>1?[Math.round(a*Q),a]:[a,Math.round(a/Q)],j=i(ab.water);r=O(...j),s=O(...j),t=O(...i(x?96:144)),v=N(...j);let l=i(ab.ink);for(let[a,b]of(u=O(...l),w=N(Math.round(l[0]/2),Math.round(l[1]/2),!0),[[f,r],[g,u],[h,t]]))a&&(T(E,b.read,{source:a.read.texture,point:[0,0],amount:[0,0,0],size:1}),P(a.read),P(a.write));(()=>{let b=document.createElement("canvas");b.width=y.width,b.height=y.height;let c=b.getContext("2d");c.scale(y.width/ac,y.height/ad);let d=document.createElement("canvas");d.width=Math.ceil(ac/4),d.height=Math.ceil(ad/4);let e=d.getContext("2d"),f=a.getBoundingClientRect(),g=[];k.forEach(({el:a},b)=>{let d=a.getBoundingClientRect(),e=getComputedStyle(a),h=d.left-f.left,i=d.top-f.top;c.font=`${e.fontStyle} ${e.fontWeight} ${e.fontSize} ${e.fontFamily}`,"letterSpacing"in c&&(c.letterSpacing=e.letterSpacing);let j=c.measureText("x");c.fillStyle="#fff",c.fillText(a.dataset.word,h,i+(d.height-j.fontBoundingBoxAscent-j.fontBoundingBoxDescent)/2+j.fontBoundingBoxAscent),g.push([h,i,d.width,d.height]),Z[b]={x:(h+d.width/2)/ac,y:1-(i+d.height/2)/ad,w:d.width/ac}});for(let a=96;a>=0;a-=8)g.forEach(([b,c,d,f],g)=>{e.fillStyle=`rgb(${g+1} 0 0)`,e.fillRect(Math.round((b-a)/4),Math.round((c-a)/4),Math.round((d+2*a)/4),Math.round((f+2*a)/4))});z.pixelStorei(z.UNPACK_FLIP_Y_WEBGL,!0),z.bindTexture(z.TEXTURE_2D,U),z.texImage2D(z.TEXTURE_2D,0,z.RGBA,z.RGBA,z.UNSIGNED_BYTE,b),z.generateMipmap(z.TEXTURE_2D),z.bindTexture(z.TEXTURE_2D,V),z.texImage2D(z.TEXTURE_2D,0,z.RGBA,z.RGBA,z.UNSIGNED_BYTE,d),z.pixelStorei(z.UNPACK_FLIP_Y_WEBGL,!1)})()},af=(a,b,c,d,e)=>{T(E,r.write,{source:r.read.texture,point:[a,b],amount:[c,d,0],size:e}),r.swap()},ag=(a,b,c,d,e)=>{T(E,u.write,{source:u.read.texture,point:[a,b],amount:c.map(a=>a*d),size:e}),u.swap()},ah={x:0,y:0,vx:0,vy:0,moved:!1,known:!1},ai=b=>{let c=a.getBoundingClientRect(),d=(b.clientX-c.left)/ac,e=1-(b.clientY-c.top)/ad;ah.known&&(ah.vx+=(d-ah.x)*Q,ah.vy+=e-ah.y,ah.moved=!0),Object.assign(ah,{x:d,y:e,known:!0})};window.addEventListener("pointermove",ai,{passive:!0});let aj=m.map((a,b)=>({from:.03+.05*b,x:.5+(2*b%m.length/Math.max(1,m.length-1)-.5)*.68,age:-1})),ak=null,al=0,am=0,an=0,ao=!1,ap=!1,aq=!1,ar=0,as=0,at=0,au=a=>{am=requestAnimationFrame(au);let c=an?(a-an)/1e3:.016;an=a,!ac||(R=.033*(0,b.O)(c/.033),(()=>{let a=d.at;S+=R;let c=(0,b.C)(a,.87,.97),e=Math.min(1,.3+.5*Q);aj.forEach((b,c)=>{if(a<b.from?b.age=-1:b.age<0&&(b.age=9*(a>.5)),b.age<0||b.age>2.4)return;b.age+=R;let d=Math.exp(-(1.3*b.age)),f=b.x+.006*Math.sin(9*b.age+c),g=.93-.2*Math.min(b.age,.8);af(f,g,5*Math.sin(7*b.age+2*c)*R,-17*e*d*R,.055*e);let h=.5+.5*Math.sin(31*b.age+c),i=.3*(.5+.5*Math.sin(19*b.age+2*c));for(let[a,j]of(ag(f,g,Y[c].map(a=>a+(1-a)*i),46*e*d*(.12+h*h)*R,.03*e),[[.45,1],[.95,-1]])){let d=b.age-a;d>0&&d<.3&&ag(b.x+j*(c%2?-.085:.085)*e/Q,.9-.25*d,Y[c],34*R,.013*e)}}),d.group!==ak&&(al=+(null!==(ak=d.group))),al*=Math.exp(-(1.5*R));let f=(0,b.O)((a-.27)/.24)*(1-(0,b.C)(a,.87,.97)),g=(0,b.j)(a,.42,.56,.87,.95);if(k.forEach((a,b)=>{let d=null===ak||a.group===ak,e=$[b],f=1-Math.exp(-(3.2*R));e.level+=((null===ak?1:d?1.9:.2)-e.level)*f,e.sink+=(.002*!d-e.sink)*f*.6,X.set([0,e.level,e.sink,d?.5+.5*(null!==ak)+4*al+2*c:0],4*b),d&&al>.12&&af(Z[b].x+Math.sin(5*S+2.4*b)*Z[b].w*.5,Z[b].y,Math.sin(3.1*S+b)*al*.9*R,Math.cos(4.3*S+1.7*b)*al*1.3*R,.11)}),z.bindTexture(z.TEXTURE_2D,W),z.texImage2D(z.TEXTURE_2D,0,z.RGBA32F,k.length,2,0,z.RGBA,z.FLOAT,X),ah.moved){let a=Math.min(1,.12/(Math.hypot(ah.vx,ah.vy)+1e-4));af(ah.x,ah.y,ah.vx*a*8,ah.vy*a*8,.075),ah.vx=ah.vy=0,ah.moved=!1}T(D,r.write,{water:r.read.texture,dye:u.read.texture,swirl:c,weight:.07*e*(1-(0,b.C)(a,.25,.4))}),r.swap(),T(F,v,{water:r.read.texture});for(let a=0;a<ab.rounds;a++)T(G,s.write,{press:s.read.texture,spread:v.texture}),s.swap();T(H,r.write,{press:s.read.texture,water:r.read.texture}),r.swap(),T(I,t.write,{water:r.read.texture,bent:t.read.texture}),t.swap();let h={words:U,which:V,state:W,gather:f,count:k.length,bent:t.read.texture};T(J,u.write,{...h,water:r.read.texture,dye:u.read.texture,fade:.05+.33*g+.25*(null!==ak)}),u.swap(),T(K,w,{dye:u.read.texture}),z.bindTexture(z.TEXTURE_2D,w.texture),z.generateMipmap(z.TEXTURE_2D),T(L,null,{...h,dye:u.read.texture,lit:w.texture,dim:1-(0,b.C)(a,.94,1)})})(),c>.1||(ar+=c,++as<50||((at=ar/as>.024?at+1:0)>1&&aa<_.length-1&&(ab=_[aa=aa<0?3:aa+1],at=0,ae(!0)),ar=as=0)))},av=()=>{let a=ap&&ao&&!document.hidden&&!aq;a&&!am?(an=ar=as=0,ah.known=!1,am=requestAnimationFrame(au)):!a&&am&&(cancelAnimationFrame(am),am=0)},aw=new IntersectionObserver(a=>{ao=a.at(-1).isIntersecting,av()});aw.observe(a);let ax=new ResizeObserver(()=>ap&&ae());ax.observe(a),document.addEventListener("visibilitychange",av);let ay=()=>!aq&&q();return y.addEventListener("webglcontextlost",ay),document.fonts.ready.then(()=>{aq||(ae(),ap=!0,p(),av())}).catch(ay),()=>{aq=!0,av(),aw.disconnect(),ax.disconnect(),document.removeEventListener("visibilitychange",av),window.removeEventListener("pointermove",ai),y.removeEventListener("webglcontextlost",ay),z.getExtension("WEBGL_lose_context")?.loseContext(),y.remove()}}],2392)}]);