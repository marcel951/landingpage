const root = document.documentElement;
const themeToggle = document.querySelector<HTMLButtonElement>('.theme-toggle');
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
const themeWave = document.querySelector<HTMLElement>('[data-theme-wave]');

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let manualTheme = false;
try {
  const saved = localStorage.getItem('theme');
  manualTheme = saved === 'light' || saved === 'dark';
} catch {
  // Storage can be unavailable in private or restricted contexts.
}

const updateThemeMeta = () => {
  const dark = root.dataset.theme === 'dark';
  themeMeta?.setAttribute('content', dark ? '#171816' : '#f5f5f2');
  themeToggle?.setAttribute('aria-pressed', String(dark));
};

themeToggle?.addEventListener('click', () => {
  const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = nextTheme;
  manualTheme = true;
  try {
    localStorage.setItem('theme', nextTheme);
  } catch {
    // The theme remains available for the current page.
  }
  updateThemeMeta();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && themeWave) {
    themeWave.classList.remove('is-active');
    void themeWave.offsetWidth;
    themeWave.classList.add('is-active');
  }
});

systemTheme.addEventListener('change', (event) => {
  if (!manualTheme) {
    root.dataset.theme = event.matches ? 'dark' : 'light';
    updateThemeMeta();
  }
});

updateThemeMeta();

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  document.querySelectorAll('[data-reveal]').forEach((element) => revealObserver.observe(element));
  root.classList.add('js');
}

// Progressive enhancement: without JavaScript all technology groups stay visible.
const techFilter = document.querySelector<HTMLElement>('[data-tech-filter]');
const techCategory = document.querySelector<HTMLSelectElement>('[data-tech-category]');
const techStatus = document.querySelector<HTMLElement>('[data-tech-status]');
const techSections = [...document.querySelectorAll<HTMLElement>('[data-tech-group]')];
if (techFilter && techCategory) {
  const filterTechnologies = () => {
    let count = 0;
    techSections.forEach((section) => {
      const visible = techCategory.value === 'all' || section.dataset.techGroup === techCategory.value;
      section.hidden = !visible;
      if (visible) count += section.querySelectorAll('.tech-item').length;
    });
    if (techStatus) techStatus.textContent = `${count} Einträge`;
  };
  techCategory.addEventListener('change', filterTechnologies);
  filterTechnologies();
  techFilter.hidden = false;
}

const timeline = document.querySelector<HTMLElement>('[data-timeline]');
const timelineSteps = document.querySelectorAll<HTMLElement>('[data-timeline-step]');
if ('IntersectionObserver' in window) {
  let timelineProgress = 0;
  const timelineObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const step = entry.target as HTMLElement;
        step.classList.add('is-active');
        timelineProgress = Math.max(timelineProgress, Number(step.dataset.step) + 1);
        timeline?.style.setProperty('--timeline-progress', String(timelineProgress));
        timelineObserver.unobserve(step);
      });
    },
    { threshold: 0.55 },
  );

  timelineSteps.forEach((step, index) => {
    step.dataset.step = String(index);
    timelineObserver.observe(step);
  });
}

const mathCanvas = document.querySelector<HTMLCanvasElement>('[data-math-field]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (mathCanvas) {
  const context = mathCanvas.getContext('2d');
  const constants = [Math.PI, Math.E, (1 + Math.sqrt(5)) / 2, Math.SQRT2];
  let width = 0;
  let height = 0;
  let frame = 0;
  let animationId: number | null = null;
  let heroVisible = !('IntersectionObserver' in window);
  const hero = mathCanvas.closest<HTMLElement>('.hero');
  const shouldAnimate = () => heroVisible && !document.hidden && !reducedMotion.matches;
  let points: Array<{ x: number; y: number; vx: number; vy: number; baseVx: number; baseVy: number }> = [];
  const pointer = { x: 0, y: 0, active: false };

  const circumcircle = (a: typeof points[number], b: typeof points[number], c: typeof points[number]) => {
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    if (Math.abs(d) < 0.001) return { x: 0, y: 0, radiusSquared: -1 };
    const a2 = a.x ** 2 + a.y ** 2;
    const b2 = b.x ** 2 + b.y ** 2;
    const c2 = c.x ** 2 + c.y ** 2;
    const x = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
    const y = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
    return { x, y, radiusSquared: (x - a.x) ** 2 + (y - a.y) ** 2 };
  };

  const triangulate = () => {
    const margin = Math.max(width, height) * 10;
    const vertices = [...points,
      { x: -margin, y: height + margin, vx: 0, vy: 0, baseVx: 0, baseVy: 0 },
      { x: width / 2, y: -margin, vx: 0, vy: 0, baseVx: 0, baseVy: 0 },
      { x: width + margin, y: height + margin, vx: 0, vy: 0, baseVx: 0, baseVy: 0 },
    ];
    let triangles = [[points.length, points.length + 1, points.length + 2]];

    points.forEach((point, pointIndex) => {
      const bad = triangles.filter(([a, b, c]) => {
        const circle = circumcircle(vertices[a], vertices[b], vertices[c]);
        return circle.radiusSquared >= 0 && (point.x - circle.x) ** 2 + (point.y - circle.y) ** 2 < circle.radiusSquared;
      });
      const edges: Array<[number, number]> = [];
      bad.forEach(([a, b, c]) => edges.push([a, b], [b, c], [c, a]));
      triangles = triangles.filter((triangle) => !bad.includes(triangle));
      const boundary = edges.filter(([a, b], index) =>
        !edges.some(([c, d], other) => other !== index && a === d && b === c),
      );
      boundary.forEach(([a, b]) => triangles.push([a, b, pointIndex]));
    });

    return triangles.filter((triangle) => triangle.every((index) => index < points.length));
  };

  const drawMathField = () => {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    const accent = getComputedStyle(root).getPropertyValue('--accent').trim();
    const triangles = triangulate();

    triangles.forEach(([a, b, c], index) => {
      context.beginPath();
      context.moveTo(points[a].x, points[a].y);
      context.lineTo(points[b].x, points[b].y);
      context.lineTo(points[c].x, points[c].y);
      context.closePath();
      context.strokeStyle = accent;
      context.globalAlpha = 0.12;
      context.lineWidth = 0.8;
      context.stroke();
      if (index % 7 === 0) {
        context.globalAlpha = 0.025 + Math.sin(frame / 90 + index) * 0.01;
        context.fillStyle = accent;
        context.fill();
      }
    });

    context.globalAlpha = 0.38;
    context.fillStyle = accent;
    points.forEach((point, index) => {
      context.beginPath();
      context.arc(point.x, point.y, index % 5 === 0 ? 2.2 : 1.4, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  };

  const animateMathField = () => {
    frame += 1;
    points.forEach((point) => {
      if (pointer.active) {
        const dx = pointer.x - point.x;
        const dy = pointer.y - point.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 220 && distance > 1) {
          const force = (1 - distance / 220) * 0.012;
          point.vx += (dx / distance) * force;
          point.vy += (dy / distance) * force;
        }
      } else {
        point.vx += (point.baseVx - point.vx) * 0.025;
        point.vy += (point.baseVy - point.vy) * 0.025;
      }
      point.vx = Math.max(-0.42, Math.min(0.42, point.vx));
      point.vy = Math.max(-0.42, Math.min(0.42, point.vy));
      point.x += point.vx;
      point.y += point.vy;
      if (point.x < 0 || point.x > width) {
        point.vx *= -1;
        point.baseVx *= -1;
      }
      if (point.y < 0 || point.y > height) {
        point.vy *= -1;
        point.baseVy *= -1;
      }
    });
    drawMathField();
    animationId = shouldAnimate() ? requestAnimationFrame(animateMathField) : null;
  };

  const resizeMathField = () => {
    const bounds = mathCanvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = Math.min(window.devicePixelRatio, 2);
    mathCanvas.width = width * ratio;
    mathCanvas.height = height * ratio;
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    points = Array.from({ length: width < 600 ? 12 : 20 }, (_, index) => {
      const value = constants[index % constants.length];
      const baseVx = Math.cos(value * (index + 1)) * 0.12;
      const baseVy = Math.sin(value * (index + 1)) * 0.12;
      return {
        x: ((index * 0.61803398875 + value) % 1) * width,
        y: ((index * value * 0.137 + constants[(index + 1) % constants.length]) % 1) * height,
        vx: baseVx,
        vy: baseVy,
        baseVx,
        baseVy,
      };
    });
    drawMathField();
  };

  new ResizeObserver(resizeMathField).observe(mathCanvas);
  new MutationObserver(drawMathField).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  hero?.addEventListener('pointermove', (event) => {
    if (reducedMotion.matches) return;
    const bounds = mathCanvas.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.active = true;
  });
  hero?.addEventListener('pointerleave', () => (pointer.active = false));
  const syncAnimation = () => {
    const running = shouldAnimate();
    hero?.toggleAttribute('data-animation-paused', !running);
    if (running && animationId === null) {
      animationId = requestAnimationFrame(animateMathField);
    } else if (!running && animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
      pointer.active = false;
    }
  };
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      syncAnimation();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', syncAnimation);
  reducedMotion.addEventListener('change', syncAnimation);
  resizeMathField();
  syncAnimation();
}
