// Arka plan: gözlükte odan görünür, burada sakin karanlık bir hacim. Ufukta gerçek göz hizasında ince ışık, yerde uzaklığı gösteren çizgiler.
// Kamera arkada açıksa (ayar) gizlenir: o zaman görüntü kendi odandır.
export default function kur(J) {
  const { THREE, sahne, tema } = J, u = { uBuz: { value: new THREE.Color(tema.ana) }, uHal: { value: 0 }, uSes: { value: 0 }, uT: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 vY; void main(){ vY = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vY; uniform vec3 uBuz; uniform float uHal, uSes, uT;
      float cizgi(float x){ float d = abs(fract(x - .5) - .5) / max(fwidth(x), 1e-4); return 1. - min(d, 1.); }
      void main(){ vec3 y = normalize(vY); float h = y.y;
        vec3 c = mix(vec3(.0032,.0095,.0155), vec3(.0008,.0022,.0042), smoothstep(-.02, .75, abs(h)));
        float on = pow(max(0., -y.z) , 3.);
        c += uBuz * (exp(-abs(h) * 16.) * (.032 + .03 * uHal + .05 * uSes) * (.35 + .65 * on));
        if (h < -.004) { vec2 p = y.xz / -h * 1.5; float uz = length(p); float s = exp(-uz * .16) * smoothstep(0., .03, -h); c += uBuz * max(cizgi(p.x), cizgi(p.y)) * s * .035; c += uBuz * max(cizgi(p.x * .2), cizgi(p.y * .2)) * s * .06;
          float d = fract(uT * .25) * 16.; c += uBuz * exp(-pow((uz - d) * 1.6, 2.)) * s * .22 * uHal; } // Jarvis çalışırken yerden geçen halka
        float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); c += (g - .5) / 255.; // bant oluşmasın
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = -10; m.frustumCulled = false; m.name = 'arka'; sahne.add(m);
  const yum = (a, b, dt, s) => a + (b - a) * (1 - Math.pow(0.5, dt / s));
  return { mesh: m, tick(dt) { m.position.copy(J.bas.konum); m.visible = !document.body.classList.contains('kamera-arkada'); const d = J.durum.jarvis; u.uT.value = J.zaman; u.uHal.value = yum(u.uHal.value, d === 'bos' ? 0 : 1, dt, 0.25); u.uSes.value = yum(u.uSes.value, J.durum.seviye || 0, dt, 0.08); } };
}
