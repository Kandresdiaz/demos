(() => {
  'use strict';
  const C = window.CARTA;
  const WHATSAPP = '573132467078';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const plata = n => '$' + n.toLocaleString('es-CO');
  const lista = n => $(`[data-lista="${n}"]`);
  const crear = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- catálogo del pedido ---------- */
  const productos = new Map();
  const registrar = (id, nombre, precio) => { productos.set(id, { nombre, precio }); return `<div class="control" data-id="${id}"></div>`; };

  const plato = (grupo, etiqueta, [nombre, precio, trae, extra]) => crear(`
    <article class="plato">
      <header><h3>${nombre}</h3><span class="precio">${plata(precio)}</span></header>
      ${typeof extra === 'string' ? `<span class="para">${extra}</span>` : ''}
      <p>${trae}</p>
      ${registrar(`${grupo}|${nombre}`, `${etiqueta} ${nombre}`.trim(), precio)}
    </article>`);

  C.hamburguesas.forEach(p => { const el = plato('h', 'Hamburguesa', p); el.dataset.carne = p[3]; lista('hamburguesas').append(el); });
  C.perros.forEach(p => lista('perros').append(plato('p', 'Perro', p)));
  C.locas.forEach((p, i) => {
    const el = plato('l', /papas/i.test(p[0]) ? '' : 'Papas locas', p);
    el.style.setProperty('--i', i); lista('locas').append(el);
  });
  C.sandwich.forEach(p => lista('sandwich').append(plato('s', '', p)));

  C.familiares.forEach(([nombre, precio, trae], i) => {
    lista('familiares').append(crear(`
      <article class="fam${i ? '' : ' abierta'}">
        <button type="button" aria-expanded="${!i}"><h3>${nombre}</h3><span class="precio">${plata(precio)}</span></button>
        <div class="cuerpo"><div><p>${trae}</p>${registrar('f|' + nombre, 'Papas locas ' + nombre, precio)}</div></div>
      </article>`));
  });
  lista('familiares').addEventListener('click', e => {
    const b = e.target.closest('.fam>button'); if (!b) return;
    const abrir = !b.parentElement.classList.contains('abierta');
    $$('.fam').forEach(f => { const si = abrir && f === b.parentElement; f.classList.toggle('abierta', si); f.firstElementChild.setAttribute('aria-expanded', si); });
    setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 420);
  });

  lista('picada').innerHTML = `<span class="precio">${plata(C.picada[1])}</span>${registrar('pi|sj', 'Picada Super Jimmy (5 personas)', C.picada[1])}`;

  C.bebidas.forEach(([nombre, precio, sabores]) => {
    const li = crear(`<li><span class="n">${nombre}</span><span class="v">${plata(precio)}</span></li>`);
    const idDe = s => `b|${nombre}${s ? '|' + s : ''}`;
    (sabores || [null]).forEach(s => registrar(idDe(s), s ? `${nombre} de ${s.toLowerCase()}` : nombre, precio));
    const control = crear(`<div class="control" data-id="${idDe(sabores && sabores[0])}"></div>`);
    li.append(control);
    if (sabores) {
      const g = crear(`<div class="sabores" role="group" aria-label="Sabor de ${nombre}">${sabores.map((s, i) => `<button type="button" aria-pressed="${!i}">${s}</button>`).join('')}</div>`);
      g.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b));
        control.dataset.id = idDe(b.textContent); pintarControl(control);
      });
      li.append(g);
    }
    lista('bebidas').append(li);
  });

  C.adicionales.forEach(([nombre, precio]) => lista('adicionales').append(crear(`
    <div class="extra"><h3>${nombre}</h3><span class="v">${plata(precio)}</span>${registrar('a|' + nombre, 'Adicional ' + nombre.toLowerCase(), precio)}</div>`)));

  /* ---------- salchipapas: medidor ---------- */
  const fichas = C.salchipapas.map(p => plato('sp', 'Salchipapa', p));
  const rango = $('#hambre'), ficha = $('#ficha'), tallas = $('#tallas');
  C.salchipapas.forEach((p, i) => tallas.append(crear(`<button type="button" data-i="${i}">${p[0]}</button>`)));
  const elegirTalla = (i, mover = true) => {
    rango.value = i;
    rango.style.setProperty('--p', (i / 5 * 100) + '%');
    rango.setAttribute('aria-valuetext', C.salchipapas[i][0]);
    ficha.replaceChildren(fichas[i]);
    pintarControl($('.control', fichas[i]));
    $$('button', tallas).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    if (mover && window.gsap && !quieto.matches) {
      gsap.fromTo(fichas[i], { scale: .9, rotate: i % 2 ? 2.5 : -2.5 }, { scale: 1, rotate: 0, duration: .45, ease: 'back.out(2.4)' });
    }
  };
  rango.addEventListener('input', () => elegirTalla(+rango.value));
  tallas.addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegirTalla(+b.dataset.i); });

  /* ---------- filtro de hamburguesas ---------- */
  $('.filtros').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('.filtros button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const n = +b.dataset.carne;
    const visibles = $$('#hamburguesas .plato').filter(p => !(p.hidden = n && +p.dataset.carne !== n));
    if (window.gsap && !quieto.matches) {
      ScrollTrigger.getAll().filter(t => t.vars.id === 'ham').forEach(t => { t.animation.progress(1); t.kill(); });
      gsap.fromTo(visibles, { opacity: 0, y: 26 }, { opacity: 1, x: 0, y: 0, rotate: 0, duration: .4, stagger: .05 });
      ScrollTrigger.refresh();
    }
  });

  /* ---------- pedido ---------- */
  let pedido = {};
  try { pedido = JSON.parse(localStorage.getItem('jimmy-pedido')) || {}; } catch { }
  for (const id in pedido) if (!productos.has(id) || !(pedido[id] > 0)) delete pedido[id];

  function pintarControl(el) {
    const id = el.dataset.id, n = pedido[id] || 0, nombre = productos.get(id).nombre;
    el.innerHTML = n
      ? `<div class="cantidad"><button type="button" data-d="-1" aria-label="Quitar uno: ${nombre}">−</button><b>${n}</b><button type="button" data-d="1" aria-label="Sumar uno: ${nombre}">+</button></div>`
      : `<button type="button" class="agregar" data-d="1" aria-label="Agregar ${nombre}">Agregar</button>`;
  }
  const entradas = () => Object.entries(pedido).map(([id, n]) => ({ id, n, ...productos.get(id) }));
  const total = () => entradas().reduce((s, x) => s + x.n * x.precio, 0);
  const barra = $('#verPedido'), dialogo = $('#pedido');

  function pintarPedido() {
    const cuantos = entradas().reduce((s, x) => s + x.n, 0);
    barra.hidden = !cuantos;
    $('#cuenta').textContent = cuantos;
    $('#total').textContent = $('#total2').textContent = plata(total());
    $('#lineas').innerHTML = entradas().map(x =>
      `<li><b>${x.nombre}</b><div class="control" data-id="${x.id}"></div><span>${plata(x.n * x.precio)}</span></li>`).join('');
    $$('.control').forEach(pintarControl);
    if (!cuantos && dialogo.open) dialogo.close();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-d]'); if (!b) return;
    const caja = b.closest('.control'), id = caja.dataset.id, d = +b.dataset.d;
    pedido[id] = Math.min(30, (pedido[id] || 0) + d);
    if (pedido[id] <= 0) delete pedido[id];
    localStorage.setItem('jimmy-pedido', JSON.stringify(pedido));
    pintarPedido();
    const foco = caja.isConnected ? caja : $(`#lineas .control[data-id="${CSS.escape(id)}"]`);
    if (foco) ($(`[data-d="${d}"]`, foco) || $('[data-d]', foco)).focus({ preventScroll: true });
    if (d > 0 && !dialogo.open && window.gsap && !quieto.matches) gsap.fromTo(barra, { scale: 1.07 }, { scale: 1, duration: .5, ease: 'elastic.out(1,.45)' });
  });

  barra.addEventListener('click', () => dialogo.showModal());
  $('#cerrar').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });
  const form = $('#formPedido');
  form.addEventListener('change', () => {
    const domicilio = form.como.value === 'Domicilio';
    $('#campoDir').hidden = !domicilio;
    form.direccion.required = domicilio;
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form), dom = f.get('como') === 'Domicilio';
    const msg = [
      'Hola Donde Jimmy, quiero hacer este pedido:', '',
      ...entradas().map(x => `• ${x.n} x ${x.nombre} — ${plata(x.n * x.precio)}`), '',
      `Total: ${plata(total())}${dom ? ' (sin domicilio)' : ''}`,
      `Nombre: ${f.get('nombre')}`,
      `Entrega: ${f.get('como')}`,
      dom ? `Dirección: ${f.get('direccion')}` : null,
      f.get('notas') ? `Notas: ${f.get('notas')}` : null
    ].filter(l => l !== null).join('\n');
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  });

  elegirTalla(0, false);
  pintarPedido();

  /* ---------- sección activa en la barra ---------- */
  const nav = $('.barra nav');
  let actual = null;
  const marcar = () => {
    const linea = innerHeight * .4;
    const s = $$('main>section').filter(x => x.getBoundingClientRect().top <= linea).pop();
    const a = s && $(`.barra nav a[href="#${s.id}"]`);
    if (a !== actual) {
      actual && actual.classList.remove('activa');
      actual = a || null;
      if (a) { a.classList.add('activa'); nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - 60, behavior: quieto.matches ? 'auto' : 'smooth' }); }
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    $('.avance').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', marcar, { passive: true });
  marcar();

  /* ---------- brasas ---------- */
  $$('.brasas').forEach(cv => {
    if (quieto.matches) return;
    const x = cv.getContext('2d');
    let w, h, chispas = [], vivo = false, id;
    const medir = () => { w = cv.width = cv.offsetWidth; h = cv.height = cv.offsetHeight; };
    // Las chispas se mueven solo en la franja visible de la sección.
    const nueva = (arriba, abajo) => ({ x: Math.random() * w, y: abajo ?? arriba + Math.random() * innerHeight, r: .6 + Math.random() * 1.9, v: .5 + Math.random() * 1.3, f: Math.random() * 6 });
    const dibujar = () => {
      const top = Math.max(0, -cv.getBoundingClientRect().top), base = Math.min(h, top + innerHeight);
      x.clearRect(0, 0, w, h);
      chispas.forEach((c, i) => {
        c.y -= c.v; c.f += .03; c.x += Math.sin(c.f) * .5;
        if (c.y < top || c.y > base + 20) chispas[i] = nueva(top, base);
        const a = Math.min(1, (c.y - top) / (innerHeight * .7));
        x.fillStyle = `rgba(255,${90 + c.r * 55 | 0},20,${a})`;
        x.beginPath(); x.arc(c.x, c.y, c.r, 0, 7); x.fill();
      });
      id = requestAnimationFrame(dibujar);
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !vivo) {
        vivo = true; medir();
        const top = Math.max(0, -cv.getBoundingClientRect().top);
        chispas = Array.from({ length: 45 }, () => nueva(top));
        dibujar();
      } else if (!e.isIntersecting && vivo) { vivo = false; cancelAnimationFrame(id); }
    }).observe(cv);
    addEventListener('resize', () => vivo && medir());
  });

  /* ---------- movimiento con GSAP ---------- */
  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Entrada: se abre el local
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.arco', { clipPath: 'inset(100% 0 0 0)', duration: 1 })
      .from('.arco .foto img', { scale: 1.45, duration: 1.6 }, 0)
      .from('h1 span', { y: -70, scale: 1.5, opacity: 0, duration: .55, stagger: .16, ease: 'back.out(1.8)' }, .55)
      .from('.sub, .acciones', { y: 24, opacity: 0, duration: .5, stagger: .12 }, 1)
      .from('.portada .lema', { clipPath: 'inset(0 100% 0 0)', duration: 1, ease: 'none' }, 1.1);

    const salida = { trigger: '.portada', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.arco .foto', { yPercent: 14, scale: 1.18, scrollTrigger: salida });
    gsap.to('h1 span:first-child', { x: -50, scrollTrigger: salida });
    gsap.to('h1 span:last-child', { x: 50, scrollTrigger: salida });

    $$('.cinta div').forEach((c, i) => gsap.fromTo(c, { x: i ? -500 : 0 }, { x: i ? 0 : -500, ease: 'none', scrollTrigger: { trigger: c.parentElement, start: 'top bottom', end: 'bottom top', scrub: .4 } }));

    // Títulos: llegan como sello
    $$('.seccion:not(#perros):not(#picada) .cabeza h2').forEach(h =>
      gsap.from(h, { scale: 1.6, opacity: 0, rotate: -4, ease: 'none', scrollTrigger: { trigger: h, start: 'top 96%', end: 'top 68%', scrub: .4 } }));

    // Hamburguesas: fotos a distinta altura, etiquetas desde los lados
    $$('.fotos.tres img').forEach((im, i) => gsap.fromTo(im, { y: [24, 40, 14][i] }, { y: [-20, -36, -10][i], ease: 'none', scrollTrigger: { trigger: '.fotos.tres', start: 'top bottom', end: 'bottom top', scrub: .5 } }));
    $$('#hamburguesas .plato').forEach((p, i) => gsap.from(p, { x: i % 2 ? 130 : -130, rotate: i % 2 ? 6 : -6, opacity: 0, ease: 'none', scrollTrigger: { id: 'ham', trigger: p, start: 'top 98%', end: 'top 76%', scrub: .3 } }));

    // Perros: el scroll hacia abajo mueve la carta de lado
    const pasillo = $('.pasillo'), riel = $('.riel');
    pasillo.classList.add('h');
    const recorrido = () => Math.max(0, riel.scrollWidth - document.documentElement.clientWidth);
    const lado = gsap.timeline({ scrollTrigger: { trigger: pasillo, start: () => `top ${$('.barra').offsetHeight}`, end: () => '+=' + recorrido(), pin: true, scrub: .5, invalidateOnRefresh: true, anticipatePin: 1 } })
      .to(riel, { x: () => -recorrido(), ease: 'none' }, 0)
      .to('.riel-barra i', { scaleX: 1, ease: 'none' }, 0);
    const alEnfocar = e => {
      const p = e.target.closest('.plato'), t = lado.scrollTrigger;
      if (!p || !e.target.matches(':focus-visible')) return;
      riel.parentElement.scrollLeft = 0;
      scrollTo({ top: t.start + Math.min(recorrido(), Math.max(0, p.offsetLeft - 24)), behavior: 'auto' });
    };
    riel.addEventListener('focusin', alEnfocar);

    // Salchipapas
    gsap.fromTo('#salchipapas .fotos img', { rotate: -10, scale: .8 }, { rotate: 5, scale: 1.04, ease: 'none', scrollTrigger: { trigger: '#salchipapas .fotos', start: 'top bottom', end: 'bottom 30%', scrub: .5 } });
    gsap.from('.tallas button', { y: 30, opacity: 0, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.tallas', start: 'top 100%', end: 'top 75%', scrub: .3 } });

    // Papas locas: la etiqueta de abajo se hunde cuando llega la siguiente
    gsap.fromTo('#locas .fotos img', { rotate: 8, scale: .75 }, { rotate: -4, scale: 1, ease: 'none', scrollTrigger: { trigger: '#locas .fotos', start: 'top bottom', end: 'center 45%', scrub: .5 } });
    const pila = $$('.pila .plato');
    pila.slice(0, -1).forEach((p, i) => gsap.to(p, { scale: .9 + i * .012, filter: 'brightness(.6)', ease: 'none', scrollTrigger: { trigger: pila[i + 1], start: 'top 55%', end: 'top 18%', scrub: true } }));

    // Familiares
    $$('.fam').forEach(f => gsap.from(f, { clipPath: 'inset(0 100% 0 0)', x: -40, ease: 'none', scrollTrigger: { trigger: f, start: 'top 97%', end: 'top 72%', scrub: .3 } }));

    // Picada: la tabla se va sirviendo
    gsap.timeline({ scrollTrigger: { trigger: '.tabla', start: () => `top ${$('.barra').offsetHeight}`, end: '+=1300', pin: true, scrub: .4, anticipatePin: 1 } })
      .from('.tabla h3', { scale: 2.4, opacity: 0, duration: 1.4 })
      .from('.trae li', { y: () => -innerHeight * .6, rotate: () => gsap.utils.random(-40, 40), opacity: 0, stagger: .8, duration: 1, ease: 'power2.in' })
      .from('.personas i', { scale: 0, stagger: .25, duration: .5, ease: 'back.out(3)' })
      .from('.cierre', { scale: .4, opacity: 0, duration: 1, ease: 'back.out(2)' })
      .to({}, { duration: 1 });

    // Sándwich: se voltean como hojas de la carta
    gsap.utils.toArray('#sandwich .plato').forEach((p, i) => gsap.from(p, { rotationY: i % 2 ? 80 : -80, opacity: 0, transformOrigin: i % 2 ? '100% 50%' : '0% 50%', ease: 'none', scrollTrigger: { trigger: p, start: 'top 98%', end: 'top 62%', scrub: .4 } }));

    // Bebidas
    $$('.bebidas li').forEach(li => gsap.from(li, { x: 90, opacity: 0, ease: 'none', scrollTrigger: { trigger: li, start: 'top 98%', end: 'top 80%', scrub: .3 } }));
    gsap.fromTo('#bebidas .fotos img', { y: 90, rotate: -8 }, { y: -60, rotate: 6, ease: 'none', scrollTrigger: { trigger: '#bebidas .dos', start: 'top bottom', end: 'bottom top', scrub: .5 } });

    // Adicionales: caen y rebotan
    gsap.from('.extra', { y: -90, opacity: 0, rotate: () => gsap.utils.random(-18, 18), duration: .7, ease: 'bounce.out', stagger: .07, scrollTrigger: { trigger: '.adicionales', start: 'top 85%', toggleActions: 'play none none reverse' } });

    // El local: la tira camina con el scroll
    const marco = $('.tira-marco');
    gsap.fromTo(marco, { scrollLeft: 0 }, { scrollLeft: () => marco.scrollWidth - marco.clientWidth, ease: 'none', scrollTrigger: { trigger: marco, start: 'top 90%', end: 'bottom 20%', scrub: .5, invalidateOnRefresh: true } });

    gsap.from('footer>*', { y: 40, opacity: 0, stagger: .1, scrollTrigger: { trigger: 'footer', start: 'top 80%' } });

    return () => { pasillo.classList.remove('h'); riel.removeEventListener('focusin', alEnfocar); };
  });

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
