/// <reference types="@webgpu/types" />
import {
  createLive2d,
  createMoc3Backend,
  createWebGl2Renderer,
} from "@doki-land/live2d";

export type Mood = "idle" | "thinking" | "speaking";

export async function animateMascot(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  mood: () => Mood,
  onFailure: () => void,
) {
  // Arch-chan uses a single equal-priority draw group. live2d.ts 0.1.0
  // sorts ties by mesh ID and reads the byte flags as int32s. Use the
  // authored draw_order_group_object.indices and flags from this MOC3.
  const order = [
    20, 28, 25, 19, 24, 16, 15, 14, 13, 12, 11, 21, 10, 22, 18, 6, 5, 9, 8, 7,
    1, 0, 4, 3, 2, 26, 23, 17, 27,
  ];
  // Rotation children in this rig use pixel units. Undo the extra scale
  // that 0.1.0 inherits from Warp14, around the animated head/neck pivots.
  const corrected = new Map<number, Float32Array>();
  let tilt = 0;
  const backend = createMoc3Backend();
  const draw = backend.getDrawables.bind(backend);
  backend.getDrawables = (model) => {
    const meshes = draw(model);
    const ordered = order.map((i) => {
      const mesh = meshes[i];
      mesh.blendMode = i === 26 ? 2 : 0;
      // The multiply shadow needs the loader's premultiplied texture.
      mesh.textureIndex = i === 26 ? 1 : 0;
      mesh.invertedMask = false;
      if (i === 19 || i === 20 || i === 27 || i === 28) return mesh;
      const neck = i === 24;
      const weight = Math.abs(tilt) / 30;
      const ox = neck ? 0.470052 : 0.466806;
      const oy = neck ? 0.250009 : 0.17577;
      const kx = neck
        ? tilt < 0
          ? 0.444166
          : 0.500049
        : tilt < 0
          ? 0.410039
          : 0.533999;
      const ky = neck
        ? tilt < 0
          ? 0.251744
          : 0.251337
        : tilt < 0
          ? 0.178444
          : 0.17924;
      const width = 0.51758124,
        height = 1.64332044;
      const cx = 2 * (-0.24317916 + width * (ox + (kx - ox) * weight));
      const cy =
        (-2 * (-0.80466431 + height * (oy + (ky - oy) * weight)) * 3508) / 4960;
      const src = mesh.vertexPositions;
      const dst = corrected.get(i) ?? new Float32Array(src.length);
      corrected.set(i, dst);
      for (let j = 0; j < src.length; j += 2) {
        dst[j] = cx + (src[j] - cx) / width;
        dst[j + 1] = cy + (src[j + 1] - cy) / height;
      }
      return { ...mesh, vertexPositions: dst };
    });
    // The iris and tongue masks in this model are also visible artwork.
    // The renderer omits mask sources from the color pass.
    return ordered.flatMap((mesh) =>
      [1, 6, 15].includes(mesh.index)
        ? [mesh, { ...mesh, index: mesh.index + order.length }]
        : [mesh],
    );
  };
  // The loader's premultiplied ImageBitmap ignores WebGL unpack flags.
  // Upload this rig's single atlas with straight alpha to avoid dark halos.
  const atlas = new Image();
  atlas.src = "/live2d/arch-chan/Arch Chan Model0.2048/texture_00.png";
  await atlas.decode();
  if (signal.aborted) return;
  const renderer = createWebGl2Renderer({ preserveDrawingBuffer: false });
  const createPass = renderer.createModelDrawPass.bind(renderer);
  renderer.createModelDrawPass = () => {
    const pass = createPass();
    const upload = pass.setTextures.bind(pass);
    pass.setTextures = (textures) =>
      upload(
        textures.flatMap((t) => [
          { ...t, image: atlas },
          { ...t, index: 1 },
        ]),
      );
    return pass;
  };
  const runtime = createLive2d({ renderer, backends: [backend] });
  runtime.actor.setTransform({
    anchorY: 0,
    y: -0.03,
    scaleX: 1.32,
    scaleY: (1.32 * 4960) / 3508,
  });
  let frame = 0;
  const cleanup = () => {
    cancelAnimationFrame(frame);
    runtime.destroy();
  };
  signal.addEventListener("abort", cleanup, { once: true });
  canvas.addEventListener("webglcontextlost", onFailure, { signal });
  await runtime.mount(canvas);
  if (signal.aborted) return;
  await runtime.loadModel(
    new URL("/live2d/arch-chan/arch chan model0.model3.json", location.origin)
      .href,
  );
  if (signal.aborted) return;
  let targetX = 0,
    targetY = 0,
    x = 0,
    y = 0,
    previous = 0;
  let pointer: PointerEvent | null = null;
  const center = () => {
    pointer = null;
    targetX = targetY = 0;
  };
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer = e;
    },
    { signal, passive: true },
  );
  document.addEventListener("pointerleave", center, { signal });
  window.addEventListener("blur", center, { signal });
  const tick = (now: number) => {
    if (signal.aborted) return;
    frame = requestAnimationFrame(tick);
    if (document.hidden || now - previous < 40) return;
    const dt = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    if (pointer) {
      const e = pointer;
      pointer = null;
      const rect = canvas.getBoundingClientRect();
      targetX = Math.tanh((e.clientX - rect.left - rect.width / 2) / 300);
      targetY = Math.tanh((rect.top + rect.height * 0.33 - e.clientY) / 270);
    }
    const t = now / 1000;
    x += (targetX - x) * dt * 6;
    y += (targetY - y) * dt * 6;
    const state = mood();
    const blink = Math.min(1, Math.abs((t % 4.7) - 2.3) * 10);
    const set = (id: string, value: number) => runtime.setParameter(id, value);
    try {
      set("ParamAngleX", 16 * x);
      set("ParamAngleY", 11 * y + Math.sin(t * 1.6) * 2);
      tilt +=
        ((state === "thinking" ? -12 : Math.sin(t * 1.1) * 3) - tilt) * dt * 5;
      set("ParamAngleZ", tilt);

      set("ParamBreath", 0.5 + 0.45 * Math.sin(t * 1.8));
      set("ParamEyeBallX", x * 0.78);
      set("ParamEyeBallY", y * 0.66);
      set("ParamEyeLOpen", blink);
      set("ParamEyeROpen", blink);
      set("ParamMouthForm", state === "thinking" ? 0 : 0.5);
      set(
        "ParamMouthOpenY",
        state === "speaking" ? 0.38 + 0.28 * Math.sin(22 * t) : 0,
      );
      set("Hair1", Math.sin(t * 1.7) * 0.18);
      set("Hair2", Math.cos(t * 1.35) * 0.15);
      runtime.update(dt);
    } catch {
      cancelAnimationFrame(frame);
      onFailure();
    }
  };
  tick(performance.now());
}
