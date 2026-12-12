(() => {
  'use strict';
  const $ = (selector, element = document) => element.querySelector(selector);
  const $$ = (selector, element = document) => Array.from(element.querySelectorAll(selector));
  const menu = $('.menu');
  const nav = $('nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!$('header').contains(event.target)) setMenu(false);
  });
  $('#year').textContent = new Date().getFullYear();
  const viewButtons = $$('[data-view]');
  function setView(view) {
    $('#projects').classList.toggle('list', view === 'list');
    viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  }
  viewButtons.forEach(btn => btn.addEventListener('click', () => {
    setView(btn.dataset.view);
    try { localStorage.setItem('hs-layout', btn.dataset.view); } catch {}
  }));
  try { if (localStorage.getItem('hs-layout') === 'list') setView('list'); } catch {}
  let messageTimer;
  $$('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    const value = button.dataset.copy;
    let success = false;
    try {
      await navigator.clipboard.writeText(value);
      success = true;
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents($('a', button.parentNode));
      selection.removeAllRanges();
      selection.addRange(range);
      try { success = document.execCommand('copy'); } catch {}
      if (success) selection.removeAllRanges();
    }
    clearTimeout(messageTimer);
    $$('.channel use').forEach(icon => {if (icon.closest('button')) icon.setAttribute('href','#copy');});
    if (success) $('use', button).setAttribute('href', '#check');
    const status = $('#copy-status');
    status.textContent = success ? (value.includes('@') ? 'Email copied' : 'Phone number copied') : 'Select the text and copy it manually.';
    messageTimer = setTimeout(() => {
      status.textContent = '';
      $('use', button).setAttribute('href', '#copy');
    }, 2500);
  }));

  const dialog = $('#demo');
  const content = $('#demo-content');
  const demos = { pulse: showPulse, haven: showHaven, sona: showSona };
  $$('[data-demo]').forEach(button => button.addEventListener('click', () => {
    $('#demo-title').textContent = $('.project-info strong', button).textContent;
    demos[button.dataset.demo]();
    dialog.showModal();
    dialog.scrollTop = 0;
  }));
  $('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => content.replaceChildren());

  const numbers = new Intl.NumberFormat('en-US');
  const dollars = value => '$' + numbers.format(value);
  function showPulse() {
    content.innerHTML = `
    <div class="analytics">
      <div class="overview">
        <h3><svg viewBox="0 0 36 32" aria-hidden="true"><use href="#pulse"/></svg>Overview</h3>
        <div role="group" aria-label="Time period" class="ranges">
          ${[7,30,90].map(n => `<button data-period="${n}">${n} days</button>`).join('')}
        </div>
      </div>
      <div class="metrics" role="group" aria-label="Chart metric">
        <button data-metric="0">Total visits<strong></strong></button>
        <button data-metric="1">Page views<strong></strong></button>
      </div>
      <div class="reading" aria-live="polite"></div>
      <div class="plot">
        <svg viewBox="0 0 640 190" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#b2fc6b" stop-opacity=".36"/><stop offset="1" stop-color="#b2fc6b" stop-opacity="0"/></linearGradient></defs>
          <path d="M0 5h640M0 50h640M0 95h640M0 140h640M0 185h640" stroke="#ffffff26" stroke-dasharray="4 5"/>
          <path class="area" fill="url(#area)"/>
          <path class="line" fill="none" stroke="#b2fc6b" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        </svg>
        <i></i>
        <input aria-label="Explore daily data" type="range" min="0" step="1">
      </div>
      <div class="axis"><span></span><span></span></div>
      <p class="fineprint">Sample data. Drag across the chart or use the keyboard to inspect a day.</p>
    </div>`;
    let period = 30, metric = 0;
    const slider = $('.plot input');
    const series = [[], []];
    // Generate a repeatable set of example measurements for both traffic metrics.
    for (let day=0; day<90; day++) {
      const visits = Math.round(390 + day*5.6 + 100*Math.sin(day*2.05) + 96*Math.sin(day*.58) + 50*Math.cos(day*3.3));
      series[0].push(visits);
      series[1].push(Math.round(visits*(2.76+.38*Math.sin(day*1.51))));
    }
    const sum = values => values.reduce((total,value) => total+value, 0);
    [24856,68431].forEach((target,k) => {
      const ratio = target / sum(series[k].slice(-30));
      series[k] = series[k].map(n => Math.round(n*ratio));
      series[k][89] += target - sum(series[k].slice(-30));
    });
    function dateLabel(index) {
      const date = new Date();
      date.setDate(date.getDate() - (period-1-index));
      return date.toLocaleDateString('en-US', {day:'numeric', month:'short'});
    }
    let data, top;
    function inspect(index) {
      const text = `${dateLabel(index)} · ${numbers.format(data[index])} ${metric ? 'page views':'visits'}`;
      $('.reading').textContent = text;
      slider.setAttribute('aria-valuetext', text);
      slider.value = index;
      $('.plot i').style.left = `${index/(period-1)*100}%`;
      $('.plot i').style.top = `${(185 - data[index]/top*175)/190*100}%`;
    }
    function render() {
      $$('[data-period]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.period) === period));
      $$('[data-metric]').forEach((b,k) => {
        b.setAttribute('aria-pressed', metric===k);
        $('strong', b).textContent = numbers.format(sum(series[k].slice(-period)));
      });
      data = series[metric].slice(-period);
      top = Math.max(...data);
      const line = data.map((v,i) => `${i===0 ? 'M':'L'}${(640*i/(period-1)).toFixed(2)} ${(185-v/top*175).toFixed(2)}`).join(' ');
      $('.plot .line').setAttribute('d', line);
      $('.plot .area').setAttribute('d', `${line}V190H0Z`);
      slider.max = period - 1;
      $('.axis span:first-child').textContent = dateLabel(0);
      $('.axis span:last-child').textContent = dateLabel(period-1);
      inspect(period-1);
    }
    slider.addEventListener('input', () => inspect(slider.valueAsNumber));
    slider.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const box = slider.getBoundingClientRect();
      inspect(Math.min(period-1, Math.max(0, Math.round((event.clientX-box.left)/box.width*(period-1)))));
    });
    $$('[data-period]').forEach(b => b.onclick = () => {period = Number(b.dataset.period); render();});
    $$('[data-metric]').forEach(b => b.onclick = () => {metric = Number(b.dataset.metric); render();});
    render();
  }
  function showHaven() {
    const now = new Date();
    // Use calendar days to keep nightly rates independent of daylight saving time.
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const day = 86400000;
    const iso = ms => new Date(ms).toISOString().slice(0,10);
    content.innerHTML = `
      <div class="cabin">
        <div class="cabin-picture"><h3>Haven</h3></div>
        <div class="cabin-body">
          <div class="cost-heading"><h4>Plan your stay</h4><span>$180 per night</span></div>
          <div class="date-pair">
            <label>Check in<input type="date" id="arrival" min="${iso(today)}" max="9999-12-30" value="${iso(today+7*day)}" required></label>
            <label>Check out<input type="date" id="departure" min="${iso(today+8*day)}" max="9999-12-31" value="${iso(today+9*day)}" required></label>
            <label>Guests<select id="guests">${[1,2,3,4].map(n=>`<option value="${n}" ${n===2?'selected':''}>${n} ${n===1?'guest':'guests'}</option>`).join('')}</select></label>
          </div>
          <div class="estimate" aria-live="polite"></div>
          <p class="fineprint">Sample prices in USD. This estimate does not create a reservation.</p>
        </div>
      </div>`;
    $('.cabin-picture').style.setProperty('--cabin-image', 'url("' + $('.haven-cover img').src + '")');
    const start = $('#arrival'), end = $('#departure'), guests = $('#guests'), out = $('.estimate');
    function estimate() {
      const nights = (end.valueAsNumber - start.valueAsNumber) / day;
      if (!start.validity.valid || !end.validity.valid || !Number.isInteger(nights) || nights < 1) {
        out.textContent = 'Choose a check-in date from today onward and a later check-out date.';
        return;
      }
      const extra = Math.max(0, Number(guests.value)-2);
      const price = 180*nights + extra*25*nights + 40;
      out.innerHTML = `<div><span>${nights} ${nights===1?'night':'nights'} × $180</span><b>${dollars(nights*180)}</b></div>
        ${extra ? `<div><span>${extra} extra ${extra===1?'guest':'guests'} at $25 per night</span><b>${dollars(extra*25*nights)}</b></div>`:''}
        <div><span>Cleaning fee</span><b>$40</b></div>
        <div><strong>Estimated total</strong><strong>${dollars(price)}</strong></div>`;
    }
    start.addEventListener('change', () => {
      if (start.validity.valid) {
        end.min = iso(start.valueAsNumber + day);
        if (end.valueAsNumber <= start.valueAsNumber) end.value = end.min;
      }
      estimate();
    });
    [start,end,guests].forEach(c => c.addEventListener('input', estimate));
    estimate();
  }
  const bag = [0,0];
  function showSona() {
    content.innerHTML = `<div class="shop">
      <div class="product-image"><img src="${$('.sona-cover img').src}" alt="Silver over-ear headphones with black cushions"></div>
      <div class="product">
        <p class="product-label">WIRELESS HEADPHONES</p><h3>Sona One</h3>
        <p>Brushed silver finish with soft, over-ear cushions.</p>
        <label><input type="checkbox" id="case"> Include a travel case (+$29)</label>
        <button class="buy"></button>
        <div class="cart" aria-live="polite"></div>
        <p class="fineprint">Demo bag only. No orders or payments.</p>
      </div></div>`;
    const box = $('#case'), buy = $('.buy'), cart = $('.cart');
    function updatePrice() {
      buy.textContent = 'Add to bag · ' + dollars(box.checked ? 278 : 249);
    }
    function updateBag() {
      const total = bag[0]*249+bag[1]*278;
      const lines = bag.map((n,i) => n ? `<div class="cart-line">
          <span>${i ? 'Sona One + case':'Sona One'}</span>
          <div class="amount"><button aria-label="Remove one ${i?'set with case':'headphone set'}" data-index="${i}" data-step="-1">−</button><span>${n}</span><button aria-label="Add one ${i?'set with case':'headphone set'}" data-index="${i}" data-step="1">+</button></div>
        </div>`:'').join('');
      cart.innerHTML = total ? `${lines}<div class="subtotal"><strong>Bag total</strong><strong>${dollars(total)}</strong></div>`:'Your bag is empty.';
      $$('[data-step]',cart).forEach(button => button.onclick = () => {
        const i = Number(button.dataset.index);
        bag[i] = Math.max(0,bag[i] + Number(button.dataset.step));
        updateBag();
        const next = $(`[data-index="${i}"][data-step="${button.dataset.step}"]`,cart) || buy;
        next.focus({preventScroll:true});
      });
    }
    box.addEventListener('change',updatePrice);
    buy.addEventListener('click',()=>{bag[box.checked?1:0]++;updateBag();});
    updatePrice();
    updateBag();
  }
})();
