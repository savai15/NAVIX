// NAVIX Ambient Particle System — subtle floating dots with mouse interaction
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
  var COUNT = 25;
  var CONNECT_DIST = 120;
  var REPEL_DIST = 100;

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
    this.x = Math.random() * W;
    this.y = Math.random() * H;
    this.vx = (Math.random() - 0.5) * 0.3;
    this.vy = (Math.random() - 0.5) * 0.3;
    this.size = Math.random() * 1.5 + 0.5;
    this.alpha = Math.random() * 0.15 + 0.05;
    this.pulse = Math.random() * Math.PI * 2;
  }

  Particle.prototype.update = function() {
    this.pulse += 0.01;
    var dx = mouseX - this.x;
    var dy = mouseY - this.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < REPEL_DIST && dist > 0) {
      var force = (REPEL_DIST - dist) / REPEL_DIST * 0.5;
      this.x -= (dx / dist) * force;
      this.y -= (dy / dist) * force;
    }
    this.x += this.vx;
    this.y += this.vy;
    if (this.x < -10) this.x = W + 10;
    if (this.x > W + 10) this.x = -10;
    if (this.y < -10) this.y = H + 10;
    if (this.y > H + 10) this.y = -10;
  };

  Particle.prototype.draw = function() {
    var a = this.alpha + Math.sin(this.pulse) * 0.03;
    ctx.fillStyle = 'rgba(255,143,41,' + a + ')';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  };

  for (var i = 0; i < COUNT; i++) {
    particles.push(new Particle());
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    // Draw connection lines
    for (var i = 0; i < particles.length; i++) {
      for (var j = i + 1; j < particles.length; j++) {
        var dx = particles[i].x - particles[j].x;
        var dy = particles[i].y - particles[j].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONNECT_DIST) {
          var a = (1 - dist / CONNECT_DIST) * 0.06;
          ctx.strokeStyle = 'rgba(255,143,41,' + a + ')';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
    // Update and draw particles
    for (var i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }
    requestAnimationFrame(frame);
  }
  frame();
})();
