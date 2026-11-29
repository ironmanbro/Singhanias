/* Maa's Kitchen layer: time-of-day greeting, touch lean, scroll steam, snack pairing hint.
   API: Kitchen.greeting(hour) -> {en, hi} · Kitchen.pairFor(id, cartIds) -> id|null */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAIR = { swali: 'chakli', chakli: 'chivda', chivda: 'swali' };
  const NAME = { swali: ['Swali', 'स्वाली'], chakli: ['Chakli', 'चकली'], chivda: ['Chiwda', 'चिवड़ा'] };
  const hi = () => document.documentElement.lang === 'hi';

  function greeting(h) {
    if (h < 12) return { en: "Good morning! Maa's rasoi is warm. Chai and Swali?", hi: 'सुप्रभात! माँ की रसोई गरम है। चाय के साथ स्वाली?' };
    if (h < 17) return { en: 'Namaste! Something crunchy for the afternoon?', hi: 'नमस्ते! दोपहर के लिए कुछ कुरकुरा?' };
    if (h < 21) return { en: 'Snack time! Fresh from Maa\'s kitchen.', hi: 'नाश्ते का समय! माँ की रसोई से ताज़ा।' };
    return { en: 'Late night craving? Chiwda is ready.', hi: 'रात की भूख? चिवड़ा तैयार है।' };
  }

  function pairFor(id, cartIds) {
    const inCart = new Set(cartIds);
    const first = PAIR[id];
    if (first && !inCart.has(first)) return first;
    return Object.keys(PAIR).find(p => p !== id && !inCart.has(p)) || null;
  }

  const idOf = sku => { const s = String(sku || '').split('-')[0].toLowerCase(); return s === 'chiwda' ? 'chivda' : s; };
  function cartIds() {
    try {
      return JSON.parse(localStorage.getItem('singhanias_cart') || '[]')
        .flatMap(i => i.type === 'single' ? [idOf(i.sku)] : (i.items || []).map(x => idOf(x.sku)));
    } catch (e) { return []; }
  }

  let target = null, clearT;
  function hint(added) {
    const pair = pairFor(added, cartIds());
    if (!pair || !window.Mathu) return;
    target = pair; clearTimeout(clearT); clearT = setTimeout(() => { target = null; }, 7000);
    const n = NAME[added], p = NAME[pair];
    window.Mathu.say(`Loved ${n[0]}? ${p[0]} goes great with it. Tap to see!`, `${n[1]} पसंद आई? ${p[1]} इसके साथ बढ़िया लगती है। देखिए!`, 6000);
  }

  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) { const id = add.dataset.add; setTimeout(() => hint(id), 3300); return; }
    if (target && e.target.closest('.m-msg')) {
      const b = document.querySelector(`[data-add="${target}"]`); target = null;
      if (b) b.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
  });

  if (!reduced) {
    document.querySelectorAll('[data-crunch]').forEach(el => {
      el.style.transition = 'transform .15s ease-out';
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(600px) rotateY(${(nx * 16).toFixed(2)}deg) rotateX(${(-ny * 16).toFixed(2)}deg)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    const art = document.getElementById('shop-art');
    if (art) {
      art.style.position = 'relative';
      art.insertAdjacentHTML('beforeend', '<div class="k-steam" aria-hidden="true"><i></i><i></i><i></i></div>');
      const steam = art.querySelector('.k-steam'); let tick = false;
      addEventListener('scroll', () => { if (tick) return; tick = true; requestAnimationFrame(() => { steam.style.setProperty('--sy', (scrollY % 400 / 40).toFixed(1) + 'px'); tick = false; }); }, { passive: true });
    }
  }

  window.Kitchen = { greeting, pairFor };
})();
