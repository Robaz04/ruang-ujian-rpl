"use client";

import { useEffect, useRef } from "react";

const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 position = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_spacing;
uniform float u_radius;
uniform vec3 u_dot_color;
out vec4 outColor;

float hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p.x + p.y) * 43758.5453);
}

void main() {
  vec2 pixel = gl_FragCoord.xy;
  vec2 cell = floor(pixel / u_spacing);
  vec2 local = mod(pixel, u_spacing);

  float seed = hash(cell);
  vec2 center = vec2(0.5) * u_spacing;
  // Chebyshev distance -> square dots centered in each cell.
  vec2 delta = abs(local - center);
  float dist = max(delta.x, delta.y);

  float dotMask = 1.0 - smoothstep(u_radius - 1.0, u_radius + 1.0, dist);
  float pulse = 0.62 + 0.38 * sin(u_time * (0.6 + seed * 1.2) + seed * 6.2831);
  float distanceFromCenter = distance(pixel / u_resolution, vec2(0.5, 0.5));
  float vignette = 1.0 - smoothstep(0.12, 0.72, distanceFromCenter);

  float alpha = dotMask * pulse * (0.25 + seed * 0.45) * vignette;
  // Premultiply so transparent pixels carry no color (avoids gray flood).
  outColor = vec4(u_dot_color * alpha, alpha);
}`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
  label: string,
) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(
      `Login WebGL ${label} shader compilation failed:`,
      gl.getShaderInfoLog(shader) ?? "No compiler details available.",
    );
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function LoginWebGLBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
    });
    if (!canvas || !gl) return;

    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER, "vertex");
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER, "fragment");
    if (!vertexShader || !fragmentShader) {
      if (vertexShader) gl.deleteShader(vertexShader);
      if (fragmentShader) gl.deleteShader(fragmentShader);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      return;
    }
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(
        "Login WebGL program linking failed:",
        gl.getProgramInfoLog(program) ?? "No linker details available.",
      );
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      return;
    }

    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
    const timeLocation = gl.getUniformLocation(program, "u_time");
    const spacingLocation = gl.getUniformLocation(program, "u_spacing");
    const radiusLocation = gl.getUniformLocation(program, "u_radius");
    const dotColorLocation = gl.getUniformLocation(program, "u_dot_color");
    const start = performance.now();
    let frame = 0;
    let previousFrame = 0;
    let isDark = document.querySelector(".app-shell")?.getAttribute("data-theme") !== "light";

    const themeObserver = new MutationObserver(() => {
      isDark = document.querySelector(".app-shell")?.getAttribute("data-theme") !== "light";
    });
    const themeRoot = document.querySelector(".app-shell");
    if (themeRoot) themeObserver.observe(themeRoot, { attributes: true, attributeFilter: ["data-theme"] });

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.floor(canvas.clientWidth * ratio);
      const height = Math.floor(canvas.clientHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (now - previousFrame < 33) return;
      previousFrame = now;
      resize();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform1f(timeLocation, (now - start) / 1000);
      gl.uniform1f(spacingLocation, 18);
      gl.uniform1f(radiusLocation, 3);
      gl.uniform3f(dotColorLocation, isDark ? 0.92 : 0.12, isDark ? 0.92 : 0.12, isDark ? 0.92 : 0.12);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      themeObserver.disconnect();
      gl.detachShader(program, vertexShader);
      gl.detachShader(program, fragmentShader);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, []);

  return <canvas aria-hidden="true" className="login-webgl" ref={canvasRef} />;
}
