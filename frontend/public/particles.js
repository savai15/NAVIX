// NAVIX High-Tech Cybernetic Particle & Energy Shockwave System
(function(){
  if(window._navixParticles) return;
  window._navixParticles = true;

  var canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;';
  document.body.prepend(canvas);
  var ctx = canvas.getContext('2d');
  var W, H;
  var mouseX = -999, mouseY = -999;
  var particles = [];
  var shockwaves = [];
  var COUNT = 35;
  var SPEED_MULT = 1.0;
  var CONNECT_DIST = 140;
  var REPEL_DIST = 120;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  document.addEventListener('mousemove', function(e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function Particle() {
    this.reset();
  }

  Particle.prototype.reset = function() {
    this.x = Math.random() * W;
    this.y = Math.random() * H;
    this.vx = (Math.random() - 0.5) * 0.4 * SPEED_MULT;
    this.vy = (Math.random() - 0.5) * 0.4 * SPEED_MULT;
    this.size = Math.random() * 2 + 0.8;
    this.alpha = Math.random() * 0.25 + 0.1;
    this.pulse = Math.random() * Math.PI * 2;
    this.isEnergyNode = Math.random() > 0.8;
  };

  Particle.prototype.update = function() {
    this.pulse += 0.02;
    var dx = mouseX - this.x;
    var dy = mouseY - this.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < REPEL_DIST && dist > 0) {
      var force = (REPEL_DIST - dist) / REPEL_DIST * 0.8;
      this.x -= (dx / dist) * force;
      this.y -= (dy / dist) * force;
    }
    this.x += this.vx * SPEED_MULT;
    this.y += this.vy * SPEED_MULT;
    if (this.x < -20) this.x = W + 20;
    if (this.x > W + 20) this.x = -20;
    if (this.y < -20) this.y = H + 20;
    if (this.y > H + 20) this.y = -20;
  };

  Particle.prototype.draw = function() {
    var a = Math.max(0.05, this.alpha + Math.sin(this.pulse) * 0.08);
    var color = this.isEnergyNode ? '255, 143, 41' : '16, 185, 129';
    ctx.fillStyle = 'rgba(' + color + ',' + a + ')';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();

    if (this.isEnergyNode) {
      ctx.fillStyle = 'rgba(255, 143, 41,' + (a * 0.3) + ')';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  function initParticles(num) {
    particles = [];
    for (var i = 0; i < num; i++) {
      particles.push(new Particle());
    }
  }
  initParticles(COUNT);

  window.setNavixParticleDensity = function(num) {
    COUNT = Math.max(10, Math.min(80, num));
    initParticles(COUNT);
  };
  window.setNavixParticleSpeed = function(speed) {
    SPEED_MULT = speed;
  };

  function frame() {
    ctx.clearRect(0, 0, W, H);

    // Connect particles
    for (var i = 0; i < particles.length; i++) {
      for (var j = i + 1; j < particles.length; j++) {
        var dx = particles[i].x - particles[j].x;
        var dy = particles[i].y - particles[j].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONNECT_DIST) {
          var a = (1 - dist / CONNECT_DIST) * 0.12;
          ctx.strokeStyle = 'rgba(255, 143, 41, ' + a + ')';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }

    // Update & draw particles
    for (var i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }
    requestAnimationFrame(frame);
  }
  frame();
})();
