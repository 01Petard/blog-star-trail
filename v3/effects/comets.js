/**
 * [INPUT]: sky.js 提供局部画布、彗尾参数和可见时间。
 * [OUTPUT]: createComets 以 WebGL 2 绘制双彗星，失效时交回 Canvas 2D。
 * [POS]: 只渲染彗尾覆盖的窄条区域，沿用星轨的时钟。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
const vertex = `#version 300 es
out vec2 point;
void main() {
  vec2 uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  point = vec2(uv.x, 1.0 - uv.y) * vec2(720., 256.) - vec2(40., 168.);
  gl_Position = vec4(uv * 2.0 - 1.0, 0., 1.);
}`

const fragment = `#version 300 es
precision highp float;
in vec2 point;
out vec4 color;
uniform vec4 shape;
uniform vec3 core;
uniform vec3 motion;
uniform float angle;

float gaussian(float d) {
  return exp2(-d * d);
}

float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}

// 彗核沿切线方向从尖端展开。高亮脊线和外层散射使用不同的衰减长度。
vec3 nucleus(float x, float y, float radius, vec3 tint) {
  float extent = max(x, 0.) / core.x;
  float taper = smoothstep(-.7, 9., x);
  float width = max(.45 * fwidth(y), radius * core.y * (.18 + taper) / (1. + 1.8 * extent));
  float spine = gaussian(y / width) * smoothstep(-.8, 1.2, x) * exp(-2.4 * extent);
  float flame = gaussian(y / (width * 2.8)) * smoothstep(-2., 5., x) * exp(-3. * extent);
  float halo = gaussian((x - 6.) / (core.z * 1.25)) * gaussian(y / (core.z * .4));
  halo *= smoothstep(-30., 4., x);
  return motion.y * (vec3(3.8, 3.6, 3.5) * spine + tint * (flame * 2.6 + halo * .64));
}

vec3 primary(vec2 p) {
  float t = clamp(p.x / 650., 0., 1.);
  float d = p.y - shape.x * sin(p.x * (3.141593 / 650.));
  float spread = 1. - exp(-t * 5.);
  float fade = smoothstep(-6., 4., p.x) * (1. - smoothstep(.10, 1., t));
  float w = 1.2 + shape.y * spread;
  float pink = d - shape.w * t * (1.4 - .4 * t);
  // 沿弧长移动连续噪声，横向保留细丝，尾端随距离逐渐扩散。
  vec2 uv = vec2((t - motion.x) * 8., d / w * 2.4);
  float warp = noise(uv * vec2(.72, .43)) - .5;
  uv.y += warp * .85;
  // 小于像素的细丝逐渐淡出，避免缩放和运动时出现闪点。
  float footprint = fwidth(uv.y);
  float fine = 1. - smoothstep(.35, 1.1, footprint * 5.);
  float fibers = noise(uv * vec2(1.8, 5.));
  float wisps = .5 + (noise(uv) - .5) * .62
              + (noise(uv * vec2(2.1, 2.6)) - .5) * .38 * (1. - smoothstep(.2, .5, footprint));
  float density = 1. + (wisps - .5) * 2.1 * smoothstep(0., .18, t);
  float axis = d + spread * (3. + warp * 4.);
  // 绕主脊逐渐散开的纤维，与宽光晕一起衰减。
  float silk = fine * smoothstep(.48, .98, fibers) * gaussian(axis / (1.6 * w));
  float veil = gaussian((d + 8. * spread) / (6. + shape.z * spread));
  float beam = gaussian(axis / w);
  float strand = gaussian(axis / (.85 + 3.5 * spread));
  float fringe = gaussian((pink + warp * 3. * spread) / (1.2 + 5.5 * spread));
  vec3 blue = mix(vec3(.12, .9, 1.65), vec3(.035, .20, .74), smoothstep(.04, .66, t));
  vec3 light = vec3(.035, .23, .62) * veil * motion.z;
  light += blue * (beam * .86 + strand * 1.1) * density;
  light += vec3(.22, .66, .92) * silk * spread * (.35 + wisps);
  light += vec3(.81, .21, .57) * (fringe + .36 * gaussian(pink / (.9 + w))) * spread * density;
  return light * fade + nucleus(p.x, d, 1., vec3(.12, .78, 1.8));
}

vec2 rotatePoint(vec2 p, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

vec3 companion(vec2 p) {
  vec2 q = rotatePoint(rotatePoint(p, angle) - vec2(104., -32.5), 1.23);
  float t = clamp(q.x / 185., 0., 1.);
  float d = q.y + 10. * t - 24. * t * t;
  float flow = noise(vec2(12. * t - motion.x * 34., d * .45));
  float tail = gaussian(d / (.8 + 1.9 * t)) + .29 * gaussian(d / (3.5 + 7. * t));
  vec3 tint = mix(vec3(1.8, .16, .29), vec3(.42, .16, .87), smoothstep(.08, .85, t));
  vec3 light = tint * tail * (.8 + .4 * flow) * smoothstep(-1., 5., q.x) * (1. - smoothstep(.03, 1., t));
  return light + nucleus(q.x * 2.9, d * 1.8, .83, vec3(2., .12, .27));
}

void main() {
  vec3 emission = primary(point) + companion(point);
  emission *= 1. - smoothstep(105., 128., abs(point.y + 40.));
  vec3 rgb = 1. - exp(-emission);
  color = vec4(rgb, max(rgb.r, max(rgb.g, rgb.b)));
}`

export function createComets(canvas, config, redraw) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false })
  if (!gl)
    return null

  function compile() {
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program)
      return null
    }
    gl.useProgram(program)
    gl.uniform4f(gl.getUniformLocation(program, 'shape'), config.cometTailCurve * 650, config.cometTailWidth * 0.42, config.cometHaloWidth * 0.45, config.cometPinkSeparation)
    gl.uniform3f(gl.getUniformLocation(program, 'core'), config.cometCoreLength, config.cometCoreRadius, config.cometGlowRadius)
    return { program, motion: gl.getUniformLocation(program, 'motion'), angle: gl.getUniformLocation(program, 'angle') }
  }

  let pipeline = compile()
  if (!pipeline)
    return null
  function lost(event) {
    event.preventDefault()
    pipeline = null
    redraw()
  }
  function restored() {
    pipeline = compile()
    redraw()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  return {
    resize(x, y, scale, angle, dpr) {
      canvas.width = Math.round(720 * scale * dpr)
      canvas.height = Math.round(256 * scale * dpr)
      canvas.style.width = `${720 * scale}px`
      canvas.style.height = `${256 * scale}px`
      canvas.style.transformOrigin = '0 0'
      canvas.style.transform = `translate(${x}px, ${y}px) rotate(${angle}rad) translate(${-40 * scale}px, ${-168 * scale}px)`
      gl.viewport(0, 0, canvas.width, canvas.height)
      if (pipeline)
        gl.uniform1f(pipeline.angle, angle)
    },
    draw(time, shimmer, breath) {
      if (!pipeline)
        return false
      gl.uniform3f(pipeline.motion, time * config.cometTailFlowSpeed, shimmer, breath)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return true
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      if (pipeline)
        gl.deleteProgram(pipeline.program)
    },
  }
}
