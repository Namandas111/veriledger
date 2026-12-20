"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface TelemetryState {
  progressPct: number;
  stageLabel: string;
  separationMm: number;
  azimuthDeg: number;
}

export function ScrollLedger3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [telemetry, setTelemetry] = useState<TelemetryState>({
    progressPct: 0,
    stageLabel: "01 / INGESTION PLANE",
    separationMm: 12,
    azimuthDeg: 28,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setWebglReady(false);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const scene = new THREE.Scene();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 7.6);
    camera.lookAt(0, 0, 0);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Architectural studio lighting
    const ambient = new THREE.AmbientLight(0xf6f4ef, 1.15);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb94e24, 0.9);
    rimLight.position.set(-6, -3, -4);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 5 stacked ledger planes representing ingestion -> rules -> variance -> math -> vault
    const layerConfigs = [
      { color: 0x111315, edge: 0x454a52, opacity: 0.14, scale: 1.0 },
      { color: 0x147254, edge: 0x147254, opacity: 0.16, scale: 0.94 },
      { color: 0xb94e24, edge: 0xb94e24, opacity: 0.24, scale: 0.88 },
      { color: 0x111315, edge: 0x626872, opacity: 0.12, scale: 0.94 },
      { color: 0x111315, edge: 0x111315, opacity: 0.2, scale: 1.0 },
    ];

    const layers: THREE.Group[] = [];
    const disposables: Array<{ dispose: () => void }> = [];

    layerConfigs.forEach((cfg) => {
      const layerGroup = new THREE.Group();
      const boxGeo = new THREE.BoxGeometry(2.9 * cfg.scale, 0.11, 2.1 * cfg.scale);
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
        roughness: 0.35,
        metalness: 0.25,
      });
      const mesh = new THREE.Mesh(boxGeo, mat);
      layerGroup.add(mesh);

      const edgesGeo = new THREE.EdgesGeometry(boxGeo);
      const lineMat = new THREE.LineBasicMaterial({
        color: cfg.edge,
        transparent: true,
        opacity: 0.72,
      });
      const wireframe = new THREE.LineSegments(edgesGeo, lineMat);
      layerGroup.add(wireframe);

      disposables.push(boxGeo, mat, edgesGeo, lineMat);
      rootGroup.add(layerGroup);
      layers.push(layerGroup);
    });

    // Precision outer ring around the ledger vault
    const ringGeo = new THREE.TorusGeometry(2.35, 0.014, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xb94e24,
      transparent: true,
      opacity: 0.42,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.2;
    rootGroup.add(ringMesh);
    disposables.push(ringGeo, ringMat);

    // Subtle vertical reference axis ticks
    const axisGeo = new THREE.CylinderGeometry(0.012, 0.012, 3.6, 12);
    const axisMat = new THREE.MeshBasicMaterial({
      color: 0x111315,
      transparent: true,
      opacity: 0.2,
    });
    const axisMesh = new THREE.Mesh(axisGeo, axisMat);
    rootGroup.add(axisMesh);
    disposables.push(axisGeo, axisMat);

    let targetScroll = 0;
    let currentScroll = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let lastHudUpdate = 0;

    const updateScrollTarget = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const handlePointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    updateScrollTarget();
    window.addEventListener("scroll", updateScrollTarget, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("resize", handleResize);

    let rafId = 0;
    const animate = (time: number) => {
      rafId = window.requestAnimationFrame(animate);

      currentScroll += (targetScroll - currentScroll) * 0.08;
      currentMouseX += (targetMouseX - currentMouseX) * 0.06;
      currentMouseY += (targetMouseY - currentMouseY) * 0.06;

      // Scroll-driven separation curve: peaks in middle section, locks back in vault section
      const explosionCurve = Math.sin(currentScroll * Math.PI);
      const spacing = 0.24 + explosionCurve * 0.44;

      layers.forEach((layer, idx) => {
        const centerOffset = idx - (layers.length - 1) / 2;
        layer.position.y = centerOffset * spacing;
        layer.position.z = Math.sin(currentScroll * Math.PI * 2 + idx * 0.65) * 0.28 * explosionCurve;
        layer.rotation.y =
          currentScroll * Math.PI * 1.4 + centerOffset * 0.14 * explosionCurve;
      });

      rootGroup.rotation.y = 0.48 + currentScroll * Math.PI * 1.65 + currentMouseX * 0.22;
      rootGroup.rotation.x = 0.26 + Math.sin(currentScroll * Math.PI) * 0.24 - currentMouseY * 0.14;

      ringMesh.rotation.z = time * 0.00025 + currentScroll * 2.4;
      ringMesh.scale.setScalar(0.92 + explosionCurve * 0.18);

      camera.position.z = 7.6 - explosionCurve * 0.85;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);

      if (time - lastHudUpdate > 90) {
        lastHudUpdate = time;
        const pct = Math.round(currentScroll * 100);
        const stageLabel =
          pct < 25
            ? "01 / INGESTION PLANE"
            : pct < 55
            ? "02 / EXPLODED AUDIT MATRIX"
            : pct < 80
            ? "03 / ENCRYPTED VAULT LOCK"
            : "04 / DISPUTE & BILLING";

        setTelemetry({
          progressPct: pct,
          stageLabel,
          separationMm: Math.round(spacing * 50),
          azimuthDeg: Math.round(((rootGroup.rotation.y * 180) / Math.PI) % 360),
        });
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateScrollTarget);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[420px] lg:min-h-[540px] flex flex-col justify-between">
      <div className="flex items-center justify-between text-[11px] font-mono-code tracking-wider uppercase text-[#585c63] border-b border-[#e2ded5] pb-2">
        <span>{telemetry.stageLabel}</span>
        <span>SCROLL {String(telemetry.progressPct).padStart(2, "0")}%</span>
      </div>

      <div
        ref={containerRef}
        className="relative flex-1 w-full min-h-[340px]"
        aria-hidden="true"
      >
        {!webglReady && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-64 h-64 border border-[#111315]/20 bg-white/60 flex flex-col items-center justify-center gap-3 p-6">
              <div className="w-36 h-3 border border-[#111315]/40 bg-[#111315]/10" />
              <div className="w-36 h-3 border border-[#147254]/60 bg-[#147254]/15" />
              <div className="w-36 h-3 border border-[#b94e24]/80 bg-[#b94e24]/20" />
              <div className="w-36 h-3 border border-[#111315]/40 bg-[#111315]/10" />
              <span className="font-mono-code text-[11px] text-[#585c63]">
                LEDGER SCHEMATIC VIEW
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#e2ded5] text-[11px] font-mono-code text-[#585c63]">
        <div>
          <span className="block text-[10px] uppercase">Layer Gap</span>
          <span className="text-[#111315] font-medium">{telemetry.separationMm} mm</span>
        </div>
        <div>
          <span className="block text-[10px] uppercase">Azimuth</span>
          <span className="text-[#111315] font-medium">{telemetry.azimuthDeg}°</span>
        </div>
        <div className="text-right">
          <span className="block text-[10px] uppercase">Render</span>
          <span className="text-[#147254] font-medium">
            {webglReady ? "WEBGL 3D" : "SCHEMATIC"}
          </span>
        </div>
      </div>
    </div>
  );
}
