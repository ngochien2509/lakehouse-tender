"use client";
import React, { useEffect, useRef } from "react";
import HeroWordmark3D from "./hero-wordmark-3d";
import RadialOrbitalTimeline, {
  type TimelineItem,
} from "./radial-orbital-timeline";

/** WebGL shader hero (nguồn: 21st.dev animated-shader-hero, shader by @atzedent)
 *  Adapt cho HUB: "use client" + bỏ styled-jsx (class .ashero-* trong globals.css)
 *  + gradient headline theo brand xanh/amber thay orange gốc. */
interface HeroProps {
  trustBadge?: {
    text: string;
    icons?: string[];
    /** Logo ngang (bản trắng, nền trong suốt) hiện NGAY DƯỚI badge. */
    logoSrc?: string;
  };
  headline: {
    line1: string;
    line2: string;
  };
  /** Wordmark Higgsfield — có thì thay text headline. introSrc (Seedance end-frame
   *  Transformer-assembly, phát 1 lần) + videoSrc (Seedance loop) + flareSrc
   *  (GPT Image 2) cấp cho canvas intro HeroWordmark3D. */
  headlineImage?: {
    src: string; alt: string;
    introSrc?: string; videoSrc?: string; flareSrc?: string;
    /** Wordmark NEWTECONS lắp ghép TRƯỚC — xong mới tới dòng HUB (startDelay). */
    preSrc?: string;
  };
  subtitle: string;
  buttons?: {
    primary?: { text: string; onClick?: () => void };
    secondary?: { text: string; onClick?: () => void };
  };
  /** Cụm icon công nghệ xoay quanh lõi (radial-orbital-timeline) — hiện bên
   *  trái hero trên màn ≥ xl, click icon mở card chi tiết tầng pipeline. */
  techOrbit?: TimelineItem[];
  /** Slot TRÁI hero (≥ xl) — robot 3D Spline interactive, đối xứng techOrbit. */
  leftSlot?: React.ReactNode;
  className?: string;
}

const defaultShaderSource = `#version 300 es
/********* made by Matthias Hurrle (@atzedent) */
precision highp float;
out vec4 O;
uniform vec2 resolution;
uniform float time;
#define FC gl_FragCoord.xy
#define T time
#define R resolution
#define MN min(R.x,R.y)
float rnd(vec2 p) {
  p=fract(p*vec2(12.9898,78.233));
  p+=dot(p,p+34.56);
  return fract(p.x*p.y);
}
float noise(in vec2 p) {
  vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f);
  float
  a=rnd(i),
  b=rnd(i+vec2(1,0)),
  c=rnd(i+vec2(0,1)),
  d=rnd(i+1.);
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
float fbm(vec2 p) {
  float t=.0, a=1.; mat2 m=mat2(1.,-.5,.2,1.2);
  for (int i=0; i<5; i++) {
    t+=a*noise(p);
    p*=2.*m;
    a*=.5;
  }
  return t;
}
float clouds(vec2 p) {
	float d=1., t=.0;
	for (float i=.0; i<3.; i++) {
		float a=d*fbm(i*10.+p.x*.2+.2*(1.+i)*p.y+d+i*i+p);
		t=mix(t,d,a);
		d=a;
		p*=2./(i+1.);
	}
	return t;
}
void main(void) {
	vec2 uv=(FC-.5*R)/MN,st=uv*vec2(2,1);
	vec3 col=vec3(0);
	float bg=clouds(vec2(st.x+T*.5,-st.y));
	uv*=1.-.3*(sin(T*.2)*.5+.5);
	for (float i=1.; i<12.; i++) {
		uv+=.1*cos(i*vec2(.1+.01*i, .8)+i*i+T*.5+.1*uv.x);
		vec2 p=uv;
		float d=length(p);
		col+=.00125/d*(cos(sin(i)*vec3(1,2,3))+1.);
		float b=noise(i+p+bg*1.731);
		col+=.002*b/length(max(p,vec2(b*p.x*.02,p.y)));
		col=mix(col,vec3(bg*.1,bg*.14,bg*.35),d);
	}
	O=vec4(col,1);
}`;

class WebGLRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private vs: WebGLShader | null = null;
  private fs: WebGLShader | null = null;
  private buffer: WebGLBuffer | null = null;
  private scale: number;
  private shaderSource: string;

  private vertexSrc = `#version 300 es
precision highp float;
in vec4 position;
void main(){gl_Position=position;}`;

  private vertices = [-1, 1, -1, -1, 1, 1, 1, -1];

  constructor(canvas: HTMLCanvasElement, scale: number) {
    this.canvas = canvas;
    this.scale = scale;
    this.gl = canvas.getContext("webgl2")!;
    this.gl.viewport(0, 0, canvas.width * scale, canvas.height * scale);
    this.shaderSource = defaultShaderSource;
  }

  updateScale(scale: number) {
    this.scale = scale;
    this.gl.viewport(0, 0, this.canvas.width * scale, this.canvas.height * scale);
  }

  compile(shader: WebGLShader, source: string) {
    const gl = this.gl;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
  }

  reset() {
    const gl = this.gl;
    if (this.program && !gl.getProgramParameter(this.program, gl.DELETE_STATUS)) {
      if (this.vs) {
        gl.detachShader(this.program, this.vs);
        gl.deleteShader(this.vs);
      }
      if (this.fs) {
        gl.detachShader(this.program, this.fs);
        gl.deleteShader(this.fs);
      }
      gl.deleteProgram(this.program);
    }
  }

  setup() {
    const gl = this.gl;
    this.vs = gl.createShader(gl.VERTEX_SHADER)!;
    this.fs = gl.createShader(gl.FRAGMENT_SHADER)!;
    this.compile(this.vs, this.vertexSrc);
    this.compile(this.fs, this.shaderSource);
    this.program = gl.createProgram()!;
    gl.attachShader(this.program, this.vs);
    gl.attachShader(this.program, this.fs);
    gl.linkProgram(this.program);
  }

  init() {
    const gl = this.gl;
    const program = this.program!;
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.vertices), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  }

  render(now = 0) {
    const gl = this.gl;
    const program = this.program;
    if (!program || gl.getProgramParameter(program, gl.DELETE_STATUS)) return;
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.uniform2f(gl.getUniformLocation(program, "resolution"), this.canvas.width, this.canvas.height);
    gl.uniform1f(gl.getUniformLocation(program, "time"), now * 1e-3);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

const useShaderBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const rendererRef = useRef<WebGLRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.getContext("webgl2")) return;

    const dpr = Math.max(1, 0.5 * window.devicePixelRatio);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;

    const renderer = new WebGLRenderer(canvas, dpr);
    rendererRef.current = renderer;
    renderer.setup();
    renderer.init();

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      renderer.updateScale(dpr);
    };

    const loop = (now: number) => {
      renderer.render(now);
      animationFrameRef.current = requestAnimationFrame(loop);
    };
    loop(0);

    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      renderer.reset();
    };
  }, []);

  return canvasRef;
};

export default function Hero({
  trustBadge,
  headline,
  headlineImage,
  subtitle,
  buttons,
  techOrbit,
  leftSlot,
  className = "",
}: HeroProps) {
  const canvasRef = useShaderBackground();

  return (
    <div className={`relative w-full h-screen overflow-hidden bg-black ${className}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-contain touch-none"
        style={{ background: "black" }}
      />

      {/* ── Tech orbit PHẢI: icon công nghệ pipeline xoay quanh lõi — mờ ẩn hiện
             theo chữ HUB (veil: fade-in blur sau khi wordmark lắp xong ~2.8s,
             rồi thở mờ 4.5s cùng nhịp wordmarkGlow; hover → rõ hẳn) ── */}
      {techOrbit && techOrbit.length > 0 && (
        <div className="absolute right-0 top-1/2 z-10 hidden h-[34rem] w-[27rem] -translate-y-1/2 xl:block 2xl:right-10">
          <div className="tech-orbit-veil h-full w-full">
            <RadialOrbitalTimeline timelineData={techOrbit} radius={150} />
          </div>
        </div>
      )}

      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-white">
        {trustBadge && (
          <div className="mb-3 ashero-fade-down flex flex-col items-center gap-3">
            <div className="flex items-center gap-2 px-6 py-3 bg-sky-400/10 backdrop-blur-md border border-sky-200/30 rounded-full text-sm">
              {trustBadge.icons?.map((icon) => (
                <span key={icon} className="text-amber-300">{icon}</span>
              ))}
              <span className="text-sky-100">{trustBadge.text}</span>
            </div>
            {trustBadge.logoSrc && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={trustBadge.logoSrc}
                alt="Newtecons"
                className="h-7 w-auto opacity-95 drop-shadow-[0_2px_12px_rgba(120,170,255,0.35)]"
              />
            )}
          </div>
        )}

        <div className="text-center space-y-4 max-w-5xl mx-auto px-4">
          {headlineImage ? (
            <div className="relative mx-auto max-w-4xl ashero-fade-up ashero-delay-200">
              {/* NEWTECONS lắp ghép trước (9 chữ ≈ 1.9s) — ngang cỡ khung user
                  chốt, cỡ chữ nhỉnh hơn dòng HUB một chút */}
              {headlineImage.preSrc && (
                <HeroWordmark3D
                  src={headlineImage.preSrc}
                  alt="NEWTECONS"
                  aspect="1344 / 320"
                  flareSrc={headlineImage.flareSrc}
                  className="mx-auto mt-1 mb-1 !w-[65%]"
                />
              )}
              {/* Intro canvas: particle assemble → video Seedance loop → tia sáng quét */}
              <HeroWordmark3D
                src={headlineImage.src}
                alt={headlineImage.alt}
                introSrc={headlineImage.introSrc}
                videoSrc={headlineImage.videoSrc}
                flareSrc={headlineImage.flareSrc}
                startDelay={headlineImage.preSrc ? 1.9 : 0}
              />
            </div>
          ) : (
            <div className="space-y-2 font-head">
              <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold bg-gradient-to-r from-sky-300 via-blue-400 to-cyan-300 bg-clip-text text-transparent ashero-fade-up ashero-delay-200">
                {headline.line1}
              </h1>
              <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold bg-gradient-to-r from-cyan-300 via-sky-400 to-amber-300 bg-clip-text text-transparent ashero-fade-up ashero-delay-400">
                {headline.line2}
              </h1>
            </div>
          )}

          <div className="max-w-3xl mx-auto ashero-fade-up ashero-delay-600">
            <p className="text-lg md:text-xl lg:text-2xl text-sky-100/90 font-light leading-relaxed">
              {subtitle}
            </p>
          </div>

          {buttons && (
            <div className="flex flex-col sm:flex-row gap-4 justify-center mt-5 ashero-fade-up ashero-delay-800">
              {buttons.primary && (
                <button
                  onClick={buttons.primary.onClick}
                  className="cursor-pointer px-8 py-4 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white rounded-full font-semibold text-lg transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-sky-500/25"
                >
                  {buttons.primary.text}
                </button>
              )}
              {buttons.secondary && (
                <button
                  onClick={buttons.secondary.onClick}
                  className="cursor-pointer px-8 py-4 bg-sky-400/10 hover:bg-sky-400/20 border border-sky-200/30 hover:border-sky-200/50 text-sky-100 rounded-full font-semibold text-lg transition-all duration-300 hover:scale-105 backdrop-blur-sm"
                >
                  {buttons.secondary.text}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Slot TRÁI: robot 3D Spline — đặt SAU content overlay (inset-0 z-10)
             + z-20 để canvas Spline nhận chuột (robot nhìn theo con trỏ) ── */}
      {leftSlot && (
        <div className="absolute left-0 top-1/2 z-20 hidden h-[30rem] w-[24rem] -translate-y-1/2 xl:block 2xl:left-10">
          {leftSlot}
        </div>
      )}
    </div>
  );
}
