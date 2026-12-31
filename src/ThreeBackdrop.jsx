import { useEffect, useRef } from "react";
import * as THREE from "three";

function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 0.52 : 0.23;
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function heartShape() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.34);
  shape.bezierCurveTo(-0.62, 0.78, -0.83, 0.03, 0, -0.56);
  shape.bezierCurveTo(0.83, 0.03, 0.62, 0.78, 0, 0.34);
  shape.closePath();
  return shape;
}

export default function ThreeBackdrop({ scene = 0 }) {
  const canvasRef = useRef(null);
  const sceneIndex = useRef(scene);
  sceneIndex.current = scene;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smallScreen = window.matchMedia("(max-width: 700px)").matches;
    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !smallScreen,
        powerPreference: "low-power"
      });
    } catch {
      canvas.style.display = "none";
      return undefined;
    }

    const world = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 40);
    camera.position.set(0, 0, 14);
    camera.lookAt(0, 0, 0);

    const colors = [0x7fa5c4, 0xe2a5b3, 0xe4c58e, 0xf5eee0];
    const materials = colors.map((color, index) => new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: index === 3 ? 0.52 : 0.44,
      side: THREE.DoubleSide,
      depthWrite: false
    }));

    const starGeometry = new THREE.ShapeGeometry(starShape());
    const heartGeometry = new THREE.ShapeGeometry(heartShape());
    const paperGeometry = new THREE.PlaneGeometry(1, 0.62);
    const beadGeometry = new THREE.SphereGeometry(0.055, 8, 8);
    const objects = [];
    let worldHalfWidth = 5 * (window.innerWidth / window.innerHeight);
    const particleCount = smallScreen ? 18 : 32;

    for (let i = 0; i < particleCount; i++) {
      const kind = i % 7 === 0 ? "heart" : i % 4 === 0 ? "star" : i % 5 === 0 ? "bead" : "paper";
      const geometry = kind === "heart" ? heartGeometry : kind === "star" ? starGeometry : kind === "bead" ? beadGeometry : paperGeometry;
      const material = materials[(i * 3 + Math.floor(i / 4)) % materials.length];
      const mesh = new THREE.Mesh(geometry, material);
      const scale = kind === "bead" ? 0.7 + Math.random() * 1.2 : 0.12 + Math.random() * (kind === "paper" ? 0.2 : 0.16);
      mesh.scale.setScalar(scale);
      mesh.position.set((Math.random() - 0.5) * worldHalfWidth * 1.65, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 2.6);
      mesh.rotation.set(Math.random() * 1.5, Math.random() * 1.5, Math.random() * Math.PI);
      world.add(mesh);
      objects.push({
        mesh,
        anchorX: mesh.position.x,
        phase: Math.random() * Math.PI * 2,
        speed: 0.08 + Math.random() * 0.2,
        sway: 0.05 + Math.random() * 0.13,
        spin: (Math.random() - 0.5) * 0.32
      });
    }

    const haloGeometry = new THREE.TorusGeometry(0.54, 0.012, 6, 56);
    const halos = [0, 1, 2].map((index) => {
      const haloMaterial = new THREE.MeshBasicMaterial({
        color: colors[index],
        transparent: true,
        opacity: 0.18,
        depthWrite: false
      });
      const halo = new THREE.Mesh(haloGeometry, haloMaterial);
      halo.position.set(index === 1 ? 4.5 : -4.4, index === 2 ? -3.3 : 3.1, -1.8);
      halo.scale.setScalar(index === 1 ? 1.15 : 0.8);
      halo.rotation.x = 0.35 + index * 0.2;
      world.add(halo);
      return halo;
    });

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (event) => {
      pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (event.clientY / window.innerHeight - 0.5) * -2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const aspect = width / height;
      worldHalfWidth = 5 * aspect;
      camera.left = -5 * aspect;
      camera.right = 5 * aspect;
      camera.top = 5;
      camera.bottom = -5;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallScreen ? 1.15 : 1.45));
      renderer.setSize(width, height, false);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;
    let isVisible = !document.hidden;

    const renderFrame = (time = 0) => {
      const delta = Math.min((time - lastTime) / 1000 || 0, 0.04);
      lastTime = time;
      elapsed += delta;
      const activeScene = sceneIndex.current;
      const movement = activeScene === 3 ? 1.35 : activeScene === 4 ? 1.12 : 0.72;

      objects.forEach((item, index) => {
        const { mesh } = item;
        mesh.position.y += item.speed * delta * movement;
        if (mesh.position.y > 5.5) {
          mesh.position.y = -5.5;
          mesh.position.x = (Math.random() - 0.5) * worldHalfWidth * 1.65;
          item.anchorX = mesh.position.x;
        }
        mesh.position.x = item.anchorX + Math.sin(elapsed * 0.55 + item.phase) * item.sway;
        mesh.rotation.z += item.spin * delta * movement;
        mesh.rotation.x = Math.sin(elapsed * 0.35 + index) * 0.12;
        mesh.rotation.y = Math.cos(elapsed * 0.28 + item.phase) * 0.14;
      });

      halos.forEach((halo, index) => {
        halo.rotation.z += delta * (index % 2 ? -0.08 : 0.06) * movement;
        halo.rotation.x = 0.35 + Math.sin(elapsed * 0.25 + index) * 0.08;
      });

      camera.position.x += (pointer.x * 0.22 - camera.position.x) * 0.025;
      camera.position.y += (pointer.y * 0.14 - camera.position.y) * 0.025;
      camera.lookAt(0, 0, 0);
      renderer.render(world, camera);
    };

    const animate = (time) => {
      if (!isVisible) return;
      renderFrame(time);
      if (!reducedMotion) frame = window.requestAnimationFrame(animate);
    };

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible && !reducedMotion) {
        lastTime = performance.now();
        frame = window.requestAnimationFrame(animate);
      } else {
        window.cancelAnimationFrame(frame);
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    renderFrame(0);
    if (!reducedMotion) frame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      objects.length = 0;
      starGeometry.dispose();
      heartGeometry.dispose();
      paperGeometry.dispose();
      beadGeometry.dispose();
      haloGeometry.dispose();
      materials.forEach((material) => material.dispose());
      halos.forEach((halo) => halo.material.dispose());
      renderer.dispose();
    };
  }, []);

  return <div className="three-backdrop" aria-hidden="true"><canvas ref={canvasRef} /></div>;
}
