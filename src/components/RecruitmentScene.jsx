import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function RecruitmentScene() {
  const host = useRef(null);
  useEffect(() => {
    const element = host.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.z = 9;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x0f323f, 3));
    const light = new THREE.DirectionalLight(0xffffff, 4);
    light.position.set(3, 4, 5); scene.add(light);
    const group = new THREE.Group(); scene.add(group);
    const materials = [0x2dd4bf, 0x0f667b, 0x9b8bcb].map(color => new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.25 }));
    const geometry = new THREE.TorusGeometry(1, 0.065, 12, 64);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(geometry, materials[i]);
      ring.rotation.set(i * 0.8, i * 0.9, i * 0.35); group.add(ring);
    }
    const crystalGeometry = new THREE.OctahedronGeometry(0.48);
    const crystal = new THREE.Mesh(crystalGeometry, materials[0]); group.add(crystal);
    let energy = 0;
    let frame;
    let visible = true;
    let previous = performance.now();
    const input = () => { energy = Math.min(energy + 0.3, 1); };
    const form = element.closest('.dq-join');
    form.addEventListener('input', input);
    const resize = () => { const { width, height } = element.getBoundingClientRect(); renderer.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(element); resize();
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }); intersection.observe(element);
    const animate = now => {
      frame = requestAnimationFrame(animate);
      const delta = Math.min((now - previous) / 1000, 0.05); previous = now;
      if (!visible || document.hidden) return;
      energy *= Math.exp(-delta * 1.4);
      if (!reduced.matches) {
        group.rotation.y += delta * (0.18 + energy * 0.8);
        group.rotation.x = Math.sin(now * 0.0003) * 0.2;
        group.position.y = Math.sin(now * 0.0007) * 0.1;
        crystal.rotation.z += delta * (0.2 + energy);
        group.scale.setScalar(1 + energy * 0.12);
      }
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(animate);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect(); form.removeEventListener('input', input); geometry.dispose(); crystalGeometry.dispose(); materials.forEach(m => m.dispose()); renderer.dispose(); renderer.domElement.remove(); };
  }, []);
  return <div className="dq-recruitment-scene" ref={host} aria-hidden="true" />;
}
