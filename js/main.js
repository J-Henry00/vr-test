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
    this.zaklad = this.el.object3D.position.clone();
    this.el.sceneEl.addEventListener('konec-hry', function (e) {
      self.prohra = !e.detail.vyhra;
    });
  },
  tick: function (cas) {
    var rychlost = this.prohra ? 180 : 400;
    var f = Math.abs(Math.sin(cas / rychlost));
    var sklon = 20 - 35 * f * f * f; // nahoře 20°, úder do dlaně -15°
    if (this.pivot) this.pivot.object3D.rotation.set(sklon * Math.PI / 180, 25 * Math.PI / 180, 0);
    if (this.prohra) {
      var o = this.el.object3D;
      o.position.x += (0.55 - o.position.x) * 0.02;
      o.position.z += (-0.1 - o.position.z) * 0.02;
      o.rotation.y += (80 * Math.PI / 180 - o.rotation.y) * 0.03;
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
    if (this.hotovo || Date.now() < this.zamek) return;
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
    this.moznosti.setAttribute('text', 'value', '');
    this.pruh.setAttribute('visible', false);
    this.zadani.setAttribute('text', 'value', vyhra ? 'Prosel jsi!' : 'Jdes na zachody...');
    this.zadani.setAttribute('text', 'color', vyhra ? '#5fd35f' : '#c0392b');
    this.el.sceneEl.emit('konec-hry', { vyhra: vyhra });
  },

  tick: function (cas, dt) {
    if (this.hotovo) return;
    this.cas -= dt / 1000;
    var podil = Math.max(this.cas / this.limit, 0.001);
    this.pruh.object3D.scale.x = podil;
    if (this.cas <= 0) this.chyba();
  }
});
