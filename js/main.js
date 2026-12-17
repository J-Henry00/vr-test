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
      if (e.detail.vyhra) self.daruj();
    });
    // nová hra: učitel zpět na židli a se svým předmětem
    this.el.sceneEl.addEventListener('reset', function () {
      self.uberDarek();
      self.prohra = false;
      self.el.object3D.position.set(1.3, 0, -0.3);
      self.el.object3D.rotation.y = 100 * Math.PI / 180;
    });
  },
  // Výhra: učitel předmět ztratí a ten se objeví hráči na dosah ruky (#darek má grabbable už z HTML)
  daruj: function () {
    var pravitko = document.querySelector('#pravitko');
    if (pravitko) pravitko.object3D.visible = false;
    var d = document.querySelector('#darek');
    if (!d) return;
    d.removeAttribute('animation');
    d.setAttribute('position', '1.0 1.1 -0.8');
    d.object3D.visible = true;
    d.setAttribute('animation', 'property: position; to: 0.3 1.0 -0.35; dur: 900; easing: easeOutQuad');
  },

  // Nová hra: předmět se vrátí učiteli a dárek se schová daleko pod podlahu
  uberDarek: function () {
    var d = document.querySelector('#darek');
    if (d) {
      d.removeAttribute('animation');
      d.setAttribute('position', '0 -50 0');
      d.object3D.visible = false;
    }
    var pravitko = document.querySelector('#pravitko');
    if (pravitko) pravitko.object3D.visible = true;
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

// Konec po prohře: obraz zčerná a hraje zvuk z modely/prohra.mp3 (po jeho konci se obraz vrátí).
// Zvuk jde přes Web Audio (nahraný předem), prohlížeč ho odemkne při jakémkoli stisku/štípnutí;
// kdyby to nešlo, zkusí se obyčejný <audio>.
AFRAME.registerComponent('zacerneni', {
  init: function () {
    var self = this;
    var scena = this.el.sceneEl;
    this.faze = 'nic';    // nic | zhasni | ticho | rozsvit
    this.pruhlednost = 0;
    this.casovac = null;
    this.zdroj = null;
    this.buffer = null;
    this.poloha = new THREE.Vector3();

    // záložní přehrávání přes <audio>
    this.zvuk = new Audio('modely/prohra.mp3');
    this.zvuk.preload = 'auto';
    this.zvuk.addEventListener('ended', function () { self.dohrano(); });

    // Web Audio: kontext a předem dekódovaný soubor
    var AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = AC ? new AC() : null;
    if (this.ctx) {
      fetch('modely/prohra.mp3')
        .then(function (r) { return r.arrayBuffer(); })
        .then(function (data) { return self.ctx.decodeAudioData(data); })
        .then(function (b) { self.buffer = b; })
        .catch(function () { self.buffer = null; });
    }

    this.el.addEventListener('object3dset', function () {
      var m = self.el.getObject3D('mesh');
      if (m) { m.renderOrder = 999; m.frustumCulled = false; } // kreslí se úplně nakonec
    });

    // odemykání zvuku při každé příležitosti (START, RESTART, odpověď, vstup do VR, štípnutí)
    var odemkni = function () { if (self.ctx && self.ctx.state !== 'running') self.ctx.resume(); };
    var odemkniAudio = function () {
      var z = self.zvuk;
      z.muted = true;
      var pokus = z.play();
      if (pokus && pokus.then) {
        pokus.then(function () { z.pause(); z.currentTime = 0; z.muted = false; })
          .catch(function () { z.muted = false; });
      }
    };
    ['start-hry', 'restart-hry', 'odpoved', 'enter-vr'].forEach(function (n) {
      scena.addEventListener(n, odemkni);
    });
    scena.addEventListener('start-hry', odemkniAudio);
    scena.addEventListener('restart-hry', odemkniAudio);
    scena.addEventListener('enter-vr', function () {
      var relace = scena.renderer && scena.renderer.xr.getSession();
      if (!relace) return;
      ['select', 'selectstart', 'selectend', 'squeeze'].forEach(function (n) {
        relace.addEventListener(n, odemkni);
      });
    });

    scena.addEventListener('reset', function () { self.zrus(); });
    scena.addEventListener('konec-hry', function (e) {
      if (e.detail.vyhra) return;
      // nejdřív se učitel přibližuje, pak zčerná obraz a spustí se zvuk
      clearTimeout(self.casovac);
      self.casovac = setTimeout(function () {
        self.faze = 'zhasni';
        self.el.object3D.visible = true;
        self.spustZvuk();
      }, 3500);
    });
  },

  dohrano: function () {
    if (this.faze === 'zhasni' || this.faze === 'ticho') this.faze = 'rozsvit';
  },

  spustZvuk: function () {
    var self = this;
    var ctx = this.ctx;
    var hotovo = false;
    var pres = function () {
      if (hotovo) return;
      hotovo = true;
      var s = ctx.createBufferSource();
      s.buffer = self.buffer;
      s.connect(ctx.destination);
      s.onended = function () { self.dohrano(); };
      s.start();
      self.zdroj = s;
      // pojistka: obraz se vrátí nejpozději krátce po konci zvuku
      clearTimeout(self.casovac);
      self.casovac = setTimeout(function () { self.dohrano(); }, self.buffer.duration * 1000 + 1500);
    };
    var zaloha = function () {
      if (hotovo) return;
      hotovo = true;
      var z = self.zvuk;
      z.muted = false;
      z.currentTime = 0;
      var pokus = z.play();
      if (pokus && pokus.catch) {
        pokus.catch(function () {
          self.casovac = setTimeout(function () { self.dohrano(); }, 6000);
        });
      }
    };
    if (ctx && self.buffer && ctx.state === 'running') return pres();
    if (ctx) ctx.resume();
    // chvíli počkáme, jestli se kontext rozběhne; jinak zkusíme záložní <audio>
    setTimeout(function () {
      if (ctx && self.buffer && ctx.state === 'running') pres(); else zaloha();
    }, 400);
  },

  zrus: function () {
    clearTimeout(this.casovac);
    this.faze = 'nic';
    this.pruhlednost = 0;
    this.el.object3D.visible = false;
    this.zvuk.pause();
    this.zvuk.currentTime = 0;
    if (this.zdroj) {
      this.zdroj.onended = null;
      try { this.zdroj.stop(); } catch (e) { /* už dohrál */ }
      this.zdroj = null;
    }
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
      if (p >= 1) { p = 1; this.faze = 'ticho'; }
    } else if (this.faze === 'rozsvit') {
      p -= dt / 1500;
      if (p <= 0) { p = 0; this.faze = 'nic'; this.el.object3D.visible = false; }
    }
    this.pruhlednost = p;
    var m = this.el.getObject3D('mesh');
    if (m && m.material) m.material.opacity = p;
  }
});

// Skrývá ruce a paprsky, které brýle zrovna nesledují (jinak se objeví před očima)
AFRAME.registerComponent('skryt-necinne-ruce', {
  tick: function () {
    var scena = this.el.sceneEl;
    var xr = scena.renderer && scena.renderer.xr;
    var strany = [
      { jmeno: 'left', prvky: ['#leva-ruka', '#levy-paprsek'] },
      { jmeno: 'right', prvky: ['#prava-ruka', '#pravy-paprsek'] }
    ];
    var relace = xr && xr.isPresenting ? xr.getSession() : null;
    for (var i = 0; i < strany.length; i++) {
      var sledovana = true; // mimo VR (PC) nic neskrýváme
      if (relace) {
        sledovana = false;
        var zdroje = relace.inputSources;
        for (var j = 0; j < zdroje.length; j++) {
          var z = zdroje[j];
          if (z.handedness !== strany[i].jmeno || !z.hand) continue;
          sledovana = true;
          try {
            var snimek = xr.getFrame && xr.getFrame();
            var prostor = xr.getReferenceSpace();
            var zapesti = z.hand.get('wrist');
            if (snimek && prostor && zapesti) sledovana = !!snimek.getJointPose(zapesti, prostor);
          } catch (e) { /* když to nejde zjistit, ruku necháme viditelnou */ }
        }
      }
      for (var k = 0; k < strany[i].prvky.length; k++) {
        var el = document.querySelector(strany[i].prvky[k]);
        if (el) el.object3D.visible = sledovana;
      }
    }
  }
});
