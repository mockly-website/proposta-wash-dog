/* Wash Dog Oristano — bozza Mockly */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = id => document.getElementById(id);

  /* ---------- Orari (0 = domenica). Fonte: sito attuale + Google Maps, in sincronia ---------- */
  const DAY = [[], [[9,13],[15,19]], [[9,13],[15,19]], [[15,19]], [[9,13],[15,19]], [[9,13],[15,19]], [[9,12]]];
  const NOMI = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const hh = m => String(Math.floor(m/60)).padStart(2,'0') + ':' + String(m%60).padStart(2,'0');

  // Ora di Oristano, indipendente dal fuso del visitatore
  function adesso(){
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    const giorno = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday);
    return { giorno, min: +p.hour*60 + +p.minute };
  }

  function stato(){
    const {giorno, min} = adesso();
    for (const [a,b] of DAY[giorno]){
      if (min >= a*60 && min < b*60) return {aperto:true, testo:'Aperto ora', sub:'chiude alle ' + hh(b*60)};
    }
    for (const [a] of DAY[giorno]){
      if (min < a*60) return {aperto:false, testo:'Chiuso ora', sub:'riapre oggi alle ' + hh(a*60)};
    }
    for (let i = 1; i <= 7; i++){
      const g = (giorno + i) % 7;
      if (DAY[g].length){
        const quando = i === 1 ? 'domani' : NOMI[g];
        return {aperto:false, testo:'Chiuso ora', sub:'riapre ' + quando + ' alle ' + hh(DAY[g][0][0]*60)};
      }
    }
  }

  // Righe dei turni: asse delle 24 ore + barre (costruite qui, così il testo resta l'unica fonte nell'HTML)
  const turni = $('turni');
  if (turni){
    const asse = document.createElement('li');
    asse.className = 'asse'; asse.setAttribute('aria-hidden','true');
    asse.innerHTML = '<span class="tl">' + [0,6,12,18,24].map(h => `<span style="left:${h/24*100}%">${h}</span>`).join('') + '</span>';
    turni.prepend(asse);
    turni.querySelectorAll('li[data-d]').forEach(li => {
      const tl = document.createElement('span');
      tl.className = 'tl'; tl.setAttribute('aria-hidden','true');
      DAY[+li.dataset.d].forEach(([a,b]) => {
        const i = document.createElement('i');
        i.style.left = (a/24*100) + '%'; i.style.width = ((b-a)/24*100) + '%';
        tl.append(i);
      });
      li.append(tl);
    });
  }

  function aggiorna(){
    const s = stato(), {giorno, min} = adesso();
    const set = (id, t) => { const e = $(id); if (e) e.textContent = t; };
    set('statoNegozio', s.testo); set('statoNegozioSub', 'negozio con personale · ' + s.sub);
    set('statoOrari', s.testo); set('statoOrariSub', s.sub);
    for (const id of ['dotNegozio','dotOrari']){
      const d = $(id);
      if (d) d.classList.toggle('lamp--on', s.aperto);
    }
    document.querySelectorAll('#turni li[data-d]').forEach(r => {
      const oggi = +r.dataset.d === giorno;
      r.classList.toggle('oggi', oggi);
      if (oggi) r.setAttribute('aria-current','date'); else r.removeAttribute('aria-current');
      const tl = r.querySelector('.tl'); let m = tl && tl.querySelector('b');
      if (tl && oggi){
        if (!m){ m = document.createElement('b'); tl.append(m); }
        m.style.left = (min/1440*100) + '%';
      } else if (m) m.remove();
    });
  }
  aggiorna();
  setInterval(aggiorna, 30000);

  /* ---------- Gettoniera: card, programmi, vasca ---------- */
  const vasca = $('vasca'), mac = $('gettoniera'), cardBtn = $('cardBtn'), cardLbl = $('cardLbl');
  const dMain = $('dMain'), dSub = $('dSub'), disp = $('display');
  const pul = [...document.querySelectorAll('#pulsanti button')];
  const ORDINE = ['acqua','shampoo','balsamo','aspirapeli','aria','fon'];
  const NOME = {acqua:'Acqua', shampoo:'Shampoo', balsamo:'Balsamo', aspirapeli:'Aspirapeli', aria:'Aria tiepida', fon:'Fon caldo'};
  let conCard = false, prog = 'idle', giro = null;

  function mostra(main, sub){
    dMain.textContent = main; dSub.textContent = sub;
    dMain.classList.remove('cambia'); void dMain.offsetWidth; dMain.classList.add('cambia');
  }
  function imposta(p){
    prog = p; vasca.dataset.p = p;
    pul.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === p)));
  }
  function ferma(){ clearTimeout(giro); giro = null; disp.setAttribute('role','status'); }

  function ciclo(i){
    if (i >= ORDINE.length){
      imposta('idle'); giro = null; disp.setAttribute('role','status');
      mostra('Fine ciclo', 'la postazione si igienizza da sola');
      return;
    }
    imposta(ORDINE[i]);
    mostra(NOME[ORDINE[i]], 'in corso · simulazione');
    giro = setTimeout(() => ciclo(i + 1), 3600);
  }

  function inserisci(){
    conCard = true; mac.classList.add('on'); cardLbl.textContent = 'Togli la card';
    pul.forEach(b => b.setAttribute('aria-disabled','false'));
    mostra('Card letta', reduce.matches ? 'scegli il programma' : 'parte la dimostrazione');
    if (!reduce.matches){
      disp.removeAttribute('role');            // la dimostrazione non va annunciata riga per riga
      giro = setTimeout(() => ciclo(0), 1100);
    }
  }
  function togli(){
    ferma(); conCard = false; mac.classList.remove('on'); cardLbl.textContent = 'Inserisci la card';
    pul.forEach(b => b.setAttribute('aria-disabled','true'));
    imposta('idle'); mostra('Inserisci la card', 'simulazione, nessun costo');
  }
  if (vasca && mac){
    cardBtn.addEventListener('click', () => conCard ? togli() : inserisci());
    pul.forEach(b => b.addEventListener('click', () => {
      if (!conCard){
        mostra('Prima la card', 'inseriscila qui sotto');
        cardBtn.classList.remove('no'); void cardBtn.offsetWidth; cardBtn.classList.add('no');
        return;
      }
      ferma();
      imposta(b.dataset.p);
      mostra(NOME[b.dataset.p], 'scelto da te · simulazione');
    }));
  }

  /* ---------- Bolle: salgono dall'acqua, si scoppiano con il puntatore ---------- */
  const bolle = $('bolle');
  if (bolle && !reduce.matches){
    const rnd = (a,b) => a + Math.random()*(b-a);
    const RATE = {idle:.3, acqua:.8, shampoo:1.7, balsamo:1, aspirapeli:0, aria:0, fon:0};
    let vivo = 0, visibile = true;
    const nuova = () => {
      if (vivo >= 22) return;
      const H = bolle.clientHeight, W = bolle.clientWidth;
      const piena = ['acqua','shampoo','balsamo'].includes(prog);
      const s = rnd(.035, .09) * W;                        // diametro in proporzione alla vasca
      const b = document.createElement('span');
      b.className = 'bub'; vivo++;
      const base = (piena ? .5 : .26) * H - s/2;           // sotto il pelo dell'acqua
      b.style.cssText = `width:${s}px;height:${s}px;left:${rnd(.14,.82)*W}px;bottom:${base}px;--h:${rnd(.45,.85)*H}px;--sw:${rnd(-.05,.05)*W}px;--t:${rnd(3.6,6.5)}s`;
      b.addEventListener('animationend', e => { if (e.target === b){ b.remove(); vivo--; } });
      bolle.append(b);
    };
    setInterval(() => {
      if (!visibile || document.hidden) return;
      const r = RATE[prog] || 0;
      for (let n = Math.floor(r) + (Math.random() < r % 1 ? 1 : 0); n > 0; n--) nuova();
    }, 650);
    vasca.addEventListener('pointerdown', e => {
      const b = e.target.closest('.bub');
      if (!b || b.classList.contains('pop')) return;
      b.classList.add('pop');
    });
    new IntersectionObserver(([en]) => { visibile = en.isIntersecting; }).observe(vasca);
  }

  /* ---------- Comparsa al passaggio ---------- */
  const rev = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce.matches){
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
    }), {threshold:.12, rootMargin:'0px 0px -6% 0px'});
    rev.forEach(el => io.observe(el));
  } else {
    rev.forEach(el => el.classList.add('in'));
  }

  /* ---------- Linea dei passaggi che si riempie con lo scroll ---------- */
  const passi = document.querySelector('.passi');
  if (passi && !reduce.matches){
    const linea = () => {
      const r = passi.getBoundingClientRect();
      const p = Math.min(1, Math.max(0.04, (innerHeight*0.7 - r.top) / r.height));
      passi.style.setProperty('--prog', p.toFixed(3));
    };
    let tick = false;
    addEventListener('scroll', () => { if (!tick){ tick = true; requestAnimationFrame(() => { linea(); tick = false; }); } }, {passive:true});
    addEventListener('resize', linea);
    linea();
  }
})();
