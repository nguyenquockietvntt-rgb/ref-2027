"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";

export function HeroGlobe3D({ imageUrl }: { imageUrl: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;
    let disposed = false;

    try {
      const width = container.clientWidth || 560;
      const height = container.clientHeight || 520;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
      camera.position.z = 6.5;

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 0);

      // Clear previous canvas if any
      container.querySelectorAll("canvas").forEach((c) => c.remove());
      const canvas = renderer.domElement;
      canvas.style.position = "absolute";
      canvas.style.inset = "0";
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.pointerEvents = "none";
      container.appendChild(canvas);

      const group = new THREE.Group();
      scene.add(group);

      // Translucent outer wireframe globe (digital latitude/longitude grid)
      const wireGeo = new THREE.SphereGeometry(1.68, 26, 18);
      const wireMat = new THREE.MeshBasicMaterial({
        color: 0x0077ce,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      });
      const wireSphere = new THREE.Mesh(wireGeo, wireMat);
      group.add(wireSphere);

      // Glowing data nodes distributed around sphere (Fibonacci sphere)
      const nodeCount = 210;
      const positions = new Float32Array(nodeCount * 3);
      const colors = new Float32Array(nodeCount * 3);
      const blue = new THREE.Color("#00C8F0");
      const green = new THREE.Color("#63C947");
      const gold = new THREE.Color("#C99A42");

      for (let i = 0; i < nodeCount; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = 1.71;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi);
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

        const c = i % 11 === 0 ? gold : i % 3 === 0 ? green : blue;
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const nodesGeo = new THREE.BufferGeometry();
      nodesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      nodesGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      const nodesMat = new THREE.PointsMaterial({
        size: 0.048,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
      });
      group.add(new THREE.Points(nodesGeo, nodesMat));

      // Orbit Ring 1 — Digital Transformation (Blue/Cyan)
      const ringBlueGeo = new THREE.TorusGeometry(2.04, 0.014, 12, 120);
      const ringBlueMat = new THREE.MeshBasicMaterial({
        color: 0x00c8f0,
        transparent: true,
        opacity: 0.72,
      });
      const ringBlue = new THREE.Mesh(ringBlueGeo, ringBlueMat);
      ringBlue.rotation.x = Math.PI * 0.36;
      ringBlue.rotation.y = Math.PI * 0.14;
      group.add(ringBlue);

      // Orbit Ring 2 — Green Transformation (Emerald/Fresh Green)
      const ringGreenGeo = new THREE.TorusGeometry(2.18, 0.012, 12, 120);
      const ringGreenMat = new THREE.MeshBasicMaterial({
        color: 0x00865e,
        transparent: true,
        opacity: 0.65,
      });
      const ringGreen = new THREE.Mesh(ringGreenGeo, ringGreenMat);
      ringGreen.rotation.x = -Math.PI * 0.28;
      ringGreen.rotation.y = Math.PI * 0.32;
      group.add(ringGreen);

      // Subtle orbiting satellite nodes
      const satGeo = new THREE.SphereGeometry(0.065, 16, 16);
      const satBlue = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0x00c8f0 }));
      const satGreen = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0x63c947 }));
      ringBlue.add(satBlue);
      ringGreen.add(satGreen);

      // Ambient drifting particles
      const dustCount = 90;
      const dustPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (Math.random() - 0.5) * 6.5;
        dustPos[i * 3 + 1] = (Math.random() - 0.5) * 4.8;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 3.2 - 0.6;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
      const dustMat = new THREE.PointsMaterial({
        color: 0x0077ce,
        size: 0.032,
        transparent: true,
        opacity: 0.45,
      });
      const dust = new THREE.Points(dustGeo, dustMat);
      scene.add(dust);

      let targetX = 0;
      let targetY = 0;
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.42;
        targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.28;
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });

      const onResize = () => {
        if (!renderer || !container) return;
        const w = container.clientWidth || 560;
        const h = container.clientHeight || 520;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", onResize);

      let t = 0;
      let readyNotified = false;
      const animate = () => {
        if (disposed || !renderer) return;
        if (!readyNotified) {
          readyNotified = true;
          setWebglReady(true);
        }
        if (!prefersReduced) {
          t += 0.008;
          wireSphere.rotation.y += 0.0022;
          group.rotation.y += (targetX - group.rotation.y) * 0.04;
          group.rotation.x += (targetY - group.rotation.x) * 0.04;
          ringBlue.rotation.z += 0.003;
          ringGreen.rotation.z -= 0.0026;
          satBlue.position.set(Math.cos(t * 2.2) * 2.04, Math.sin(t * 2.2) * 2.04, 0);
          satGreen.position.set(Math.cos(-t * 1.9) * 2.18, Math.sin(-t * 1.9) * 2.18, 0);
          dust.rotation.y = t * 0.12;
        }
        renderer.render(scene, camera);
        rafId = requestAnimationFrame(animate);
      };
      rafId = requestAnimationFrame(animate);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("resize", onResize);
        renderer?.dispose();
        wireGeo.dispose();
        wireMat.dispose();
        nodesGeo.dispose();
        nodesMat.dispose();
        ringBlueGeo.dispose();
        ringBlueMat.dispose();
        ringGreenGeo.dispose();
        ringGreenMat.dispose();
        satGeo.dispose();
        dustGeo.dispose();
        dustMat.dispose();
        canvas.remove();
      };
    } catch {
      // Initial webglReady state is already false; silently keep static artwork fallback.
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative aspect-[4/3.4] w-full overflow-hidden rounded-[24px] border border-[#004A98]/12 bg-gradient-to-br from-[#EAF3FC] via-white to-[#EAF7F2] shadow-[0_24px_60px_rgba(0,43,99,0.12)]"
    >
      {/* Crisp Key Visual Artwork underneath the interactive 3D orbital overlay */}
      <Image
        src={imageUrl || "/images/hero-dual-transformation.webp"}
        alt="Quả địa cầu công nghệ Việt Nam kết nối Chuyển đổi số và Chuyển đổi xanh"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 52vw"
        className="object-cover object-center transition-transform duration-700"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#002B63]/20 via-transparent to-white/10"
        aria-hidden="true"
      />
      {/* Corner dual transformation indicators rendered strictly in HTML */}
      <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/80 bg-white/88 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-[#004A98] uppercase shadow-sm backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[#0077CE]" />
        Chuyển đổi số · AI &amp; Digital Twin
      </div>
      <div className="pointer-events-none absolute bottom-4 right-4 flex items-center gap-2 rounded-full border border-white/80 bg-white/88 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-[#006B4B] uppercase shadow-sm backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[#00865E]" />
        Chuyển đổi xanh · ESG &amp; Bền vững
      </div>
      {webglReady && (
        <span className="sr-only">Mô hình quả địa cầu và quỹ đạo 3D tương tác</span>
      )}
    </div>
  );
}
