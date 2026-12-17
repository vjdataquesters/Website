import PropTypes from 'prop-types';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import * as THREE from 'three';

// A perspective grid displaced on the GPU, with brighter crests on the waves.
const vertexShader = `
  uniform float time;
  varying float crest;
  void main() {
    vec3 p = position;
    float wave = sin(p.x * .53 + p.z * .48 + time) + .5 * cos(p.z * .9 - time);
    p.y += wave * .72;
    crest = (wave + 1.5) / 3.;
    vec4 view = modelViewMatrix * vec4(p, 1.);
    gl_PointSize = clamp(25. / -view.z, 1., 5.);
    gl_Position = projectionMatrix * view;
  }
`;
const fragmentShader = `
  varying float crest;
  void main() {
    float alpha = 1. - smoothstep(.22, .5, length(gl_PointCoord - .5));
    gl_FragColor = vec4(mix(vec3(.22,.55,.92), vec3(.38,1.,.82), crest), alpha * (.2 + .7 * crest));
  }
`;

export default function RecruitmentScene({ paused }) {
  const host = useRef(null);
  const stopped = useRef(paused);
  useEffect(() => { stopped.current = paused; }, [paused]);

  useEffect(() => {
    const element = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true });
    } catch { return; } // The CSS gradients and photos also work without WebGL.
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
    camera.position.set(0, 3, 9);
    camera.lookAt(0, 1.9, 0);
    const geometry = new THREE.PlaneGeometry(42, 24, 240, 135);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } }, vertexShader, fragmentShader,
      transparent: true, depthWrite: false,
    });
    const wave = new THREE.Points(geometry, material);
    wave.position.z = -6;
    wave.rotation.z = 0.16;
    scene.add(wave);

    function resize() {
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    function move(event) {
      if (stopped.current || event.pointerType !== 'mouse') return;
      gsap.to(wave.rotation, {
        z: .16 + (event.clientX / window.innerWidth - .5) * .15,
        duration: .9, overwrite: true,
      });
    }
    function draw(_, delta) {
      if (stopped.current || document.hidden) return;
      material.uniforms.time.value += Math.min(delta, 60) * .00055;
      renderer.render(scene, camera);
    }
    window.addEventListener('pointermove', move);
    gsap.ticker.add(draw);
    return () => {
      window.removeEventListener('pointermove', move);
      gsap.killTweensOf(wave.rotation);
      gsap.ticker.remove(draw);
      observer.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  return <div className="dq-recruitment-scene" ref={host} aria-hidden="true" />;
}

RecruitmentScene.propTypes = { paused: PropTypes.bool };
