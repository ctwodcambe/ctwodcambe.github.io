/* CT WOD · efeitos ao rolar a página
   - Cada bloco aparece quando entra na tela (sobe e ganha opacidade; fotos crescem; títulos vêm da esquerda).
   - Blocos irmãos entram em sequência (escada).
   - Barra fina verde no topo mostra quanto da página já foi lida.
   - "5 anos" conta de 0 a 5 quando aparece.
   Sem efeito para quem pede menos movimento no sistema (prefers-reduced-motion). */
{
  const raiz = document.documentElement;
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (calmo || !('IntersectionObserver' in window)) {
    raiz.classList.remove('js');
  } else {
    // quebra o título em palavras (mantém as cores e as barras "//")
    const quebra = titulo => {
      let i = 0;
      const anda = no => {
        for (const filho of [...no.childNodes]) {
          if (filho.nodeType === 3) {
            const pedacos = filho.textContent.split(/(\s+)/);
            const frag = document.createDocumentFragment();
            for (const p of pedacos) {
              if (!p) continue;
              if (/^\s+$/.test(p)) { frag.append(p); continue; }
              const s = document.createElement('span');
              s.className = 'palavra';
              s.style.setProperty('--i', i++);
              s.textContent = p;
              frag.append(s);
            }
            filho.replaceWith(frag);
          } else if (filho.nodeType === 1 && filho.classList.contains('barras')) {
            filho.classList.add('palavra', 'palavra--barras');
            filho.style.setProperty('--i', i++);
          } else if (filho.nodeType === 1) {
            anda(filho);
          }
        }
      };
      anda(titulo);
    };
    document.querySelectorAll('main .titulo-secao, .hero h1').forEach(quebra);

    // título principal: entra palavra por palavra assim que a página abre
    const h1 = document.querySelector('.hero h1');
    if (h1) {
      h1.dataset.anima = 'palavras';
      requestAnimationFrame(() => requestAnimationFrame(() => h1.classList.add('visivel')));
    }

    const grupos = [
      ['main .titulo-secao', 'palavras'],
      ['.apoio, main .texto, .fecho, .nota-google, .videos__dica, .final__sua', 'sobe'],
      ['.motivos .card, .tempos .card, .ganhos .card, .aula__parte, .lista-sim li, .depo, .grade__dia, .faq details', 'sobe'],
      ['.galeria img, .videos, .onde__mapa', 'cresce'],
      ['.oferta, .onde__info, main .dobra .botao, .final .botao', 'sobe']
    ];

    const alvos = [];
    for (const [seletor, tipo] of grupos) {
      document.querySelectorAll(seletor).forEach(el => {
        if (el.closest('.hero') || el.dataset.anima) return;
        el.dataset.anima = tipo;
        alvos.push(el);
      });
    }

    // um bloco dentro de outro bloco animado não anima de novo
    for (let k = alvos.length - 1; k >= 0; k--) {
      if (alvos[k].dataset.anima !== 'palavras' && alvos[k].parentElement.closest('[data-anima]')) {
        delete alvos[k].dataset.anima;
        alvos.splice(k, 1);
      }
    }

    // escada: irmãos animados entram um depois do outro
    for (const el of alvos) {
      const irmaos = [...el.parentElement.children].filter(x => x.dataset.anima);
      const i = Math.min(irmaos.indexOf(el), 5);
      if (i > 0) el.style.setProperty('--atraso', (i * 90) + 'ms');
    }

    const contar = el => {
      const alvo = parseInt(el.dataset.conta, 10);
      const ini = performance.now();
      const passo = t => {
        const p = Math.min((t - ini) / 900, 1);
        el.textContent = Math.round(alvo * (1 - (1 - p) ** 3)) + ' anos';
        if (p < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    };

    const vigia = new IntersectionObserver(entradas => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('visivel');
        vigia.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });

    alvos.forEach(el => vigia.observe(el));

    // conta "5 anos" quando a faixa de números aparece
    const numeros = document.querySelector('.numeros');
    if (numeros) {
      numeros.querySelectorAll('.numeros__lista strong').forEach(s => {
        const m = s.textContent.match(/^(\d+) anos$/);
        if (m) { s.dataset.conta = m[1]; s.textContent = '0 anos'; }
      });
      new IntersectionObserver((es, obs) => {
        if (es.some(e => e.isIntersecting)) { numeros.querySelectorAll('[data-conta]').forEach(contar); obs.disconnect(); }
      }).observe(numeros);
    }

    // barra de leitura no topo
    const barra = document.createElement('div');
    barra.className = 'progresso';
    barra.setAttribute('aria-hidden', 'true');
    document.body.prepend(barra);
    const pendentes = alvos.slice();
    let pedido = 0;
    const mede = () => {
      pedido = 0;
      const max = raiz.scrollHeight - raiz.clientHeight;
      barra.style.transform = 'scaleX(' + (max > 0 ? raiz.scrollTop / max : 0) + ')';
      // proteção: numa rolagem muito rápida, mostra tudo o que já passou da tela
      for (let k = pendentes.length - 1; k >= 0; k--) {
        const el = pendentes[k];
        if (el.classList.contains('visivel')) { pendentes.splice(k, 1); continue; }
        if (el.getBoundingClientRect().top < innerHeight) { el.classList.add('visivel'); vigia.unobserve(el); pendentes.splice(k, 1); }
      }
    };
    addEventListener('scroll', () => { if (!pedido) pedido = requestAnimationFrame(mede); }, { passive: true });
    mede();
  }
}
