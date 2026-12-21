import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** A small, on-demand product study. The SVG remains the fallback at all times. */
export function mountHeroScene(
  stage: HTMLElement,
  quality: 'full' | 'lite',
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
): () => void {
  const host = stage.querySelector<HTMLElement>('[data-stage-canvas]');
  if (!host) {
    context.getExtension('WEBGL_lose_context')?.loseContext();
    throw new Error('3D scene could not be initialized');
  }
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: quality === 'full',
      powerPreference: 'low-power',
    });
  } catch {
    context.getExtension('WEBGL_lose_context')?.loseContext();
    throw new Error('3D scene could not be initialized');
  }
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const cleanupOnFailure: (() => void)[] = [];
  let disposed = false;
  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'full' ? 1.5 : 1));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-4, 4, 3, -3, 0.1, 50);
    camera.position.set(0, 0, 12);
    const assembly = new THREE.Group();
    if (quality === 'lite') assembly.rotation.y = -0.06;
    scene.add(assembly);
    const material = (color: number, metalness = 0.15, roughness = 0.48) => {
      const m = new THREE.MeshStandardMaterial({ color, metalness, roughness });
      materials.push(m);
      return m;
    };
    const body = material(0x7189b8, 0.55, 0.3);
    const rim = material(0x142343, 0.4, 0.3);
    const panel = material(0x263b68, 0.25, 0.42);
    // A subtle light falloff gives the matte panel a surface without implying application UI.
    const panelCanvas = document.createElement('canvas');
    panelCanvas.width = 128;
    panelCanvas.height = 256;
    const paint = panelCanvas.getContext('2d');
    if (paint) {
      const gradient = paint.createLinearGradient(0, 0, 128, 256);
      gradient.addColorStop(0, '#526a98');
      gradient.addColorStop(0.42, '#30446e');
      gradient.addColorStop(1, '#172744');
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, 128, 256);
      const reflection = paint.createLinearGradient(0, 0, 110, 160);
      reflection.addColorStop(0, 'rgba(210,232,255,.16)');
      reflection.addColorStop(1, 'rgba(210,232,255,.02)');
      paint.fillStyle = reflection;
      paint.beginPath();
      paint.moveTo(0, 0);
      paint.lineTo(128, 0);
      paint.lineTo(128, 36);
      paint.lineTo(0, 142);
      paint.closePath();
      paint.fill();
      const texture = new THREE.CanvasTexture(panelCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      textures.push(texture);
      panel.map = texture;
      panel.color.set(0xffffff);
    }
    const line = material(0x7593d6, 0.2, 0.5);
    const emboss = material(0x6c8bd0, 0.28, 0.45);
    const red = material(0xe30a17);
    const box = (
      parent: THREE.Group,
      w: number,
      h: number,
      d: number,
      radius: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
    ) => {
      const g = new RoundedBoxGeometry(w, h, d, quality === 'full' ? 3 : 1, radius);
      geometries.push(g);
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    const device = new THREE.Group();
    device.position.set(0.75, 0.2, 0);
    device.rotation.set(-0.08, -0.18, -0.2);
    assembly.add(device);
    box(device, 2.25, 3.45, 0.22, 0.15, body, 0, 0, 0);
    box(device, 2.14, 3.34, 0.06, 0.12, rim, 0, 0, 0.12);
    box(device, 1.98, 3.12, 0.035, 0.09, panel, 0, 0, 0.16);
    box(device, 0.34, 0.025, 0.02, 0.01, body, 0, 1.62, 0.16);
    // An engraved open book, built from strokes on the matte panel.
    const engraving = new THREE.Group();
    device.add(engraving);
    box(engraving, 0.018, 0.54, 0.01, 0.005, line, 0, 0.15, 0.185);
    for (const side of [-1, 1]) {
      const edge = box(engraving, 0.49, 0.018, 0.01, 0.005, line, side * 0.25, 0.39, 0.185);
      edge.rotation.z = side * 0.34;
      const base = box(engraving, 0.49, 0.018, 0.01, 0.005, line, side * 0.25, -0.09, 0.185);
      base.rotation.z = side * 0.34;
      box(engraving, 0.018, 0.53, 0.01, 0.005, line, side * 0.48, 0.23, 0.185);
    }
    const screenshot = stage.dataset.screenshot;
    if (screenshot && screenshot.startsWith('/') && !screenshot.startsWith('//')) {
      new THREE.TextureLoader().load(
        screenshot,
        (texture) => {
          if (disposed) {
            texture.dispose();
            return;
          }
          textures.push(texture);
          texture.colorSpace = THREE.SRGBColorSpace;
          const image = texture.image as HTMLImageElement;
          if (!image.width || !image.height) return;
          const ratio = image.width / image.height;
          const width = Math.min(1.88, 3.02 * ratio);
          const height = width / ratio;
          const geometry = new THREE.PlaneGeometry(width, height);
          geometries.push(geometry);
          const screen = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
          materials.push(screen);
          const display = new THREE.Mesh(geometry, screen);
          display.position.z = 0.195;
          device.add(display);
          engraving.visible = false;
          schedule();
        },
        undefined,
        () => {
          /* Keep the neutral panel if the approved asset cannot load. */
        },
      );
    }
    const book = new THREE.Group();
    book.position.set(-1.95, -1.15, 0.6);
    book.rotation.set(0.34, -0.22, 0.16);
    assembly.add(book);
    box(book, 2.75, 1.68, 0.19, 0.095, body, 0, 0, -0.06);
    box(book, 2.68, 1.61, 0.05, 0.07, rim, 0, 0, 0.05);
    box(book, 2.53, 1.45, 0.025, 0.055, panel, 0, 0, 0.08);
    // A fine inset border and an embossed geometric mark on the book cover.
    box(book, 2.19, 0.012, 0.008, 0.004, emboss, 0, 0.54, 0.18);
    box(book, 2.19, 0.012, 0.008, 0.004, emboss, 0, -0.54, 0.18);
    box(book, 0.012, 1.08, 0.008, 0.004, emboss, -1.095, 0, 0.18);
    box(book, 0.012, 1.08, 0.008, 0.004, emboss, 1.095, 0, 0.18);
    const mark = box(book, 0.42, 0.018, 0.01, 0.005, emboss, -0.12, 0, 0.185);
    mark.rotation.z = 0.52;
    const mark2 = box(book, 0.42, 0.018, 0.01, 0.005, emboss, 0.12, 0, 0.185);
    mark2.rotation.z = -0.52;
    box(book, 0.065, 0.065, 0.02, 0.025, red, 1.31, 0, 0.09);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const shadowPaint = shadowCanvas.getContext('2d');
    if (shadowPaint) {
      const shade = shadowPaint.createRadialGradient(64, 64, 2, 64, 64, 63);
      shade.addColorStop(0, 'rgba(0,0,0,.35)');
      shade.addColorStop(1, 'rgba(0,0,0,0)');
      shadowPaint.fillStyle = shade;
      shadowPaint.fillRect(0, 0, 128, 128);
      const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
      textures.push(shadowTexture);
      const shadowMaterial = new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        depthWrite: false,
      });
      materials.push(shadowMaterial);
      const shadowGeometry = new THREE.PlaneGeometry(3.8, 0.72);
      geometries.push(shadowGeometry);
      const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
      shadow.position.set(-0.9, -1.98, -0.5);
      assembly.add(shadow);
    }
    scene.add(new THREE.AmbientLight(0xdde8ff, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 3.1);
    key.position.set(-3, 5, 7);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x5388ff, 2);
    fill.position.set(4, -1, 3);
    scene.add(fill);
    let visible = true,
      frame = 0,
      contextLost = false;
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0;
    const render = () => {
      frame = 0;
      if (disposed || !visible || document.hidden || contextLost) return;
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      const journey = stage.closest('.product-journey');
      const bounds = (journey ?? stage).getBoundingClientRect();
      const progress = Math.max(
        0,
        Math.min(1, (window.innerHeight * 0.65 - bounds.top) / Math.max(1, bounds.height)),
      );
      assembly.rotation.y = x + (quality === 'lite' ? -0.06 : 0) + progress * 0.48;
      assembly.rotation.x = y - progress * 0.16;
      device.position.x = 0.85 + progress * 0.12;
      device.rotation.y = -0.18 + progress * 0.34;
      book.position.x = -1.95 - progress * 0.18;
      book.position.y = -1.15 + progress * 0.2;
      book.rotation.y = -0.22 - progress * 0.3;
      renderer.render(scene, camera);
      stage.classList.add('scene-ready');
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001) frame = requestAnimationFrame(render);
    };
    const schedule = () => {
      if (!frame && visible && !document.hidden && !disposed && !contextLost)
        frame = requestAnimationFrame(render);
    };
    const resize = () => {
      const { width, height } = stage.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = width / height;
      const half = Math.max(2.55, 3.4 / ratio);
      camera.left = -half * ratio;
      camera.right = half * ratio;
      camera.top = half;
      camera.bottom = -half;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      schedule();
    };
    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 0.22;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 0.16;
      schedule();
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      schedule();
    };
    const visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else schedule();
    };
    window.addEventListener('scroll', schedule, { passive: true });
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (!visible) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else schedule();
    });
    const sizes = new ResizeObserver(resize);
    cleanupOnFailure.push(() => {
      observer.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(frame);
    });
    const lost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frame);
      frame = 0;
      stage.classList.remove('scene-ready');
    };
    const restored = () => {
      if (disposed) return;
      contextLost = false;
      schedule();
    };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    renderer.domElement.addEventListener('webglcontextrestored', restored);
    host.append(renderer.domElement);
    sizes.observe(stage);
    observer.observe(stage);
    if (quality === 'full') {
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerleave', leave);
    }
    document.addEventListener('visibilitychange', visibility);
    cleanupOnFailure.push(() => {
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('scroll', schedule);
    });
    resize();
    renderer.render(scene, camera);
    stage.classList.add('scene-ready');
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizes.disconnect();
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('scroll', schedule);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      renderer.domElement.removeEventListener('webglcontextrestored', restored);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      stage.classList.remove('scene-ready');
    };
  } catch {
    disposed = true;
    cleanupOnFailure.forEach((cleanup) => cleanup());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    stage.classList.remove('scene-ready');
    throw new Error('3D scene could not be initialized');
  }
}
