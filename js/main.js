/*
 * Escape Křižík 2 – komponenty hry (podle PLAN.md).
 * Texty ve scéně jsou bez diakritiky, výchozí písmo a-text ji nemá.
 */

// Tlačítko A/B/C: po dotyku pošle volbu hře (s krátkou pojistkou proti dvojitému stisku)
AFRAME.registerComponent('odpoved', {
  schema: { volba: { type: 'int', default: 0 } },
  init: function () {
    var self = this;
    this.posledni = 0;
    this.el.addEventListener('dotyk', function () {
      var ted = Date.now();
      if (ted - self.posledni < 500) return;
      self.posledni = ted;
      self.el.sceneEl.emit('odpoved', { volba: self.data.volba });
    });
  }
});

// Atmosféra: mlha, blikající lampa a červené zablikání tabule při chybě
AFRAME.registerComponent('blikani', {
  schema: { tabule: { type: 'selector' } },
  init: function () {
    var self = this;
    var scena = this.el.sceneEl;
    scena.setAttribute('fog', 'type: exponential; color: #050505; density: 0.2');
    this.zhasnuto = 0;
    scena.addEventListener('zle', function () {
      var t = self.data.tabule;
      if (!t) return;
      t.setAttribute('material', 'color', '#7a0000');
      setTimeout(function () { t.setAttribute('material', 'color', '#0f1a14'); }, 250);
    });
  },
  tick: function (cas, dt) {
    // lampa občas na chvíli zhasne
    if (this.zhasnuto > 0) {
      this.zhasnuto -= dt;
      if (this.zhasnuto <= 0) this.el.setAttribute('material', 'color', '#d8c27a');
    } else if (Math.random() < 0.01) {
      this.zhasnuto = 80 + Math.random() * 200;
      this.el.setAttribute('material', 'color', '#1a1608');
    }
  }
});

// Učitel: houpe pravítkem do dlaně; po prohře se přisune k hráči a otočí se k němu
AFRAME.registerComponent('ucitel', {
  init: function () {
    var self = this;
    this.pivot = document.querySelector('#ruka-pivot');
    this.prohra = false;
    this.el.sceneEl.addEventListener('konec-hry', function (e) {
      self.prohra = !e.detail.vyhra;
    });
    // nová hra: učitel zpět na židli
    this.el.sceneEl.addEventListener('reset', function () {
      self.prohra = false;
      self.el.object3D.position.set(1.3, 0, -0.3);
      self.el.object3D.rotation.y = 100 * Math.PI / 180;
    });
  },
  tick: function (cas) {
    var rychlost = this.prohra ? 180 : 400;
    var f = Math.abs(Math.sin(cas / rychlost));
    var sklon = 20 - 35 * f * f * f; // nahoře 20°, úder do dlaně -15°
    if (this.pivot) this.pivot.object3D.rotation.set(sklon * Math.PI / 180, 25 * Math.PI / 180, 0);
    if (this.prohra) {
      var o = this.el.object3D;
      o.position.x += (0.8 - o.position.x) * 0.02;
      o.position.z += (-0.1 - o.position.z) * 0.02;
      o.rotation.y += (100 * Math.PI / 180 - o.rotation.y) * 0.03;
    }
  }
});

// Zkoušení: generuje příklady, hlídá čas, životy a skóre, přepisuje tabuli
AFRAME.registerComponent('zkouseni', {
  init: function () {
    var self = this;
    this.cil = 20;
    this.cislo = 0;      // počet správných odpovědí
    this.zivoty = 3;
    this.hotovo = false;
    this.bezi = false;   // hra běží až po stisku START
    this.cas = 0;
    this.limit = 12;
    this.spravna = 0;
    this.zamek = 0;
    this.zadani = document.querySelector('#zadani');
    this.moznosti = document.querySelector('#moznosti');
    this.pocitadlo = document.querySelector('#pocitadlo');
    this.pruh = document.querySelector('#cas');
    this.el.sceneEl.addEventListener('odpoved', function (e) {
      self.vyhodnot(e.detail.volba);
    });
    // START spustí jen čekající hru, RESTART začne znovu kdykoli
    this.el.sceneEl.addEventListener('start-hry', function () {
      if (!self.bezi && !self.hotovo) self.zacit();
    });
    this.el.sceneEl.addEventListener('restart-hry', function () { self.zacit(); });
    this.pruh.setAttribute('visible', false);
    this.zadani.setAttribute('text', 'value', 'Escape Krizik 2');
    this.moznosti.setAttribute('text', 'value', 'Stiskni START');
  },

  // Nová hra od začátku (životy, skóre, tabule, učitel)
  zacit: function () {
    this.cislo = 0;
    this.zivoty = 3;
    this.hotovo = false;
    this.bezi = true;
    for (var i = 1; i <= 3; i++) document.querySelector('#zivot' + i).setAttribute('visible', true);
    this.pruh.setAttribute('visible', true);
    this.zadani.setAttribute('text', 'color', '#dfe6d8');
    this.el.sceneEl.emit('reset');
    this.dalsi();
  },

  nahodne: function (od, do_) {
    return od + Math.floor(Math.random() * (do_ - od + 1));
  },

  // Příklad podle pásma obtížnosti (n = pořadí 0–19)
  priklad: function (n) {
    var a, b, c;
    if (n < 5) {
      a = this.nahodne(2, 12); b = this.nahodne(1, 20 - a);
      return { text: a + ' + ' + b + ' = ?', vysledek: a + b };
    }
    if (n < 10) {
      if (Math.random() < 0.5) {
        a = this.nahodne(10, 40); b = this.nahodne(2, a - 1);
        return { text: a + ' - ' + b + ' = ?', vysledek: a - b };
      }
      a = this.nahodne(2, 6); b = this.nahodne(2, 6);
      return { text: a + ' x ' + b + ' = ?', vysledek: a * b };
    }
    if (n < 15) {
      a = this.nahodne(6, 12); b = this.nahodne(6, 12);
      return { text: a + ' x ' + b + ' = ?', vysledek: a * b };
    }
    a = this.nahodne(3, 9); b = this.nahodne(3, 9); c = this.nahodne(5, 30);
    if (Math.random() < 0.5) return { text: a + ' x ' + b + ' + ' + c + ' = ?', vysledek: a * b + c };
    return { text: a + ' x ' + b + ' - ' + c + ' = ?', vysledek: a * b - c };
  },

  dalsi: function () {
    var p = this.priklad(this.cislo);
    var moz = [p.vysledek];
    while (moz.length < 3) {
      var v = p.vysledek + this.nahodne(-10, 10);
      if (v >= 0 && moz.indexOf(v) === -1) moz.push(v);
    }
    // správná odpověď na náhodné místo
    this.spravna = this.nahodne(0, 2);
    moz.shift();
    moz.splice(this.spravna, 0, p.vysledek);
    this.zadani.setAttribute('text', 'value', p.text);
    this.moznosti.setAttribute('text', 'value', 'A: ' + moz[0] + '     B: ' + moz[1] + '     C: ' + moz[2]);
    this.pocitadlo.setAttribute('text', 'value', 'Priklad ' + (this.cislo + 1) + '/' + this.cil);
    // čas klesá z 12 s na 5 s
    this.limit = 12 - 7 * (this.cislo / (this.cil - 1));
    this.cas = this.limit;
    this.zamek = Date.now() + 300;
  },

  vyhodnot: function (volba) {
    if (!this.bezi || this.hotovo || Date.now() < this.zamek) return;
    if (volba === this.spravna) {
      this.cislo++;
      if (this.cislo >= this.cil) this.konec(true);
      else this.dalsi();
    } else {
      this.chyba();
    }
  },

  chyba: function () {
    var zivot = document.querySelector('#zivot' + this.zivoty);
    if (zivot) zivot.setAttribute('visible', false);
    this.zivoty--;
    this.el.sceneEl.emit('zle');
    if (this.zivoty <= 0) this.konec(false);
    else this.dalsi();
  },

  konec: function (vyhra) {
    this.hotovo = true;
    this.bezi = false;
    this.moznosti.setAttribute('text', 'value', '');
    this.pruh.setAttribute('visible', false);
    this.zadani.setAttribute('text', 'value', vyhra ? 'Prosel jsi!' : 'Jdes na zachody...');
    this.zadani.setAttribute('text', 'color', vyhra ? '#5fd35f' : '#c0392b');
    this.el.sceneEl.emit('konec-hry', { vyhra: vyhra });
  },

  tick: function (cas, dt) {
    if (!this.bezi || this.hotovo) return;
    this.cas -= dt / 1000;
    var podil = Math.max(this.cas / this.limit, 0.001);
    this.pruh.object3D.scale.x = podil;
    if (this.cas <= 0) this.chyba();
  }
});

// Tlačítka START / RESTART: po dotyku pošlou do scény událost podle nastavené akce
AFRAME.registerComponent('ovladani', {
  schema: { akce: { default: 'start-hry' } }, // start-hry | restart-hry
  init: function () {
    var self = this;
    this.posledni = 0;
    this.el.addEventListener('dotyk', function () {
      var ted = Date.now();
      if (ted - self.posledni < 500) return;
      self.posledni = ted;
      self.el.sceneEl.emit(self.data.akce);
    });
  }
});

// Konec po prohře: obraz zčerná, ozve se tleskání a řev (vyrobené přes Web Audio, bez souborů)
AFRAME.registerComponent('zacerneni', {
  init: function () {
    var self = this;
    var scena = this.el.sceneEl;
    this.faze = 'nic';    // nic | zhasni | ticho | rozsvit
    this.pruhlednost = 0;
    this.casovac = null;
    this.ctx = null;
    this.master = null;
    this.poloha = new THREE.Vector3();
    this.el.addEventListener('object3dset', function () {
      var m = self.el.getObject3D('mesh');
      if (m) { m.renderOrder = 999; m.frustumCulled = false; } // kreslí se úplně nakonec
    });
    // zvuk jde spustit až po stisku tlačítka, proto ho připravíme tady
    var priprav = function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!self.ctx) self.ctx = new AC();
      if (self.ctx.state === 'suspended') self.ctx.resume();
    };
    scena.addEventListener('start-hry', priprav);
    scena.addEventListener('restart-hry', priprav);
    scena.addEventListener('reset', function () { self.zrus(); });
    scena.addEventListener('konec-hry', function (e) {
      if (e.detail.vyhra) return;
      // nejdřív se učitel přibližuje, pak zčerná obraz
      clearTimeout(self.casovac);
      self.casovac = setTimeout(function () {
        self.faze = 'zhasni';
        self.el.object3D.visible = true;
        self.zahraj();
      }, 3500);
    });
  },

  zrus: function () {
    clearTimeout(this.casovac);
    this.faze = 'nic';
    this.pruhlednost = 0;
    this.el.object3D.visible = false;
    if (this.master && this.ctx) this.master.gain.setValueAtTime(0, this.ctx.currentTime);
  },

  // Tleskání = spousta krátkých šumových úderů, řev = zkreslené pilové vlny s vibrátem
  zahraj: function () {
    var ctx = this.ctx;
    if (!ctx) return;
    var t = ctx.currentTime + 0.05;
    var delka = 7;
    var master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    this.master = master;

    var sum = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = sum.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    for (var k = 0; k < 170; k++) {
      var s = ctx.createBufferSource();
      s.buffer = sum;
      var f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 800 + Math.random() * 2500;
      f.Q.value = 0.8;
      var g = ctx.createGain();
      var st = t + Math.random() * delka;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.5, st + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.06);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(st, Math.random() * 0.5, 0.08);
    }

    var krivka = new Float32Array(256);
    for (var j = 0; j < 256; j++) krivka[j] = Math.tanh(((j / 255) * 2 - 1) * 6);
    var zkresleni = ctx.createWaveShaper();
    zkresleni.curve = krivka;
    var pasmo = ctx.createBiquadFilter();
    pasmo.type = 'bandpass';
    pasmo.frequency.value = 1400;
    pasmo.Q.value = 0.7;
    var hlas = ctx.createGain();
    hlas.gain.setValueAtTime(0.0001, t);
    hlas.gain.linearRampToValueAtTime(0.45, t + 0.6);
    hlas.gain.setValueAtTime(0.45, t + delka - 1.5);
    hlas.gain.linearRampToValueAtTime(0.0001, t + delka);
    zkresleni.connect(pasmo); pasmo.connect(hlas); hlas.connect(master);

    var zakladni = [500, 380]; // dva hlasy
    for (var h = 0; h < 2; h++) {
      var o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(zakladni[h], t);
      o.frequency.linearRampToValueAtTime(zakladni[h] * 2.6, t + 1.5);
      o.frequency.linearRampToValueAtTime(zakladni[h] * 2.0, t + 4);
      o.frequency.linearRampToValueAtTime(zakladni[h] * 0.8, t + delka);
      var lfo = ctx.createOscillator();
      var lfoSila = ctx.createGain();
      lfo.frequency.value = 6 + h * 1.3;
      lfoSila.gain.value = 40;
      lfo.connect(lfoSila); lfoSila.connect(o.frequency);
      o.connect(zkresleni);
      o.start(t); lfo.start(t);
      o.stop(t + delka); lfo.stop(t + delka);
    }
    this.konecZvuku = delka * 1000;
  },

  tick: function (cas, dt) {
    if (this.faze === 'nic') return;
    // koule sleduje hlavu hráče
    var kamera = document.querySelector('#kamera');
    if (kamera) {
      kamera.object3D.getWorldPosition(this.poloha);
      this.el.object3D.position.copy(this.poloha);
    }
    var p = this.pruhlednost;
    if (this.faze === 'zhasni') {
      p += dt / 1200;
      if (p >= 1) {
        p = 1;
        this.faze = 'ticho';
        var self = this;
        this.casovac = setTimeout(function () { self.faze = 'rozsvit'; }, 6500);
      }
    } else if (this.faze === 'rozsvit') {
      p -= dt / 1500;
      if (p <= 0) { p = 0; this.faze = 'nic'; this.el.object3D.visible = false; }
    }
    this.pruhlednost = p;
    var m = this.el.getObject3D('mesh');
    if (m && m.material) m.material.opacity = p;
  }
});
