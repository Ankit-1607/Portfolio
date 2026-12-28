const root = document.documentElement;
const themeToggle = document.querySelector('.theme-toggle');
let savedTheme;

try {
  savedTheme = localStorage.getItem('theme');
} catch (error) {
  console.warn('Could not read the saved theme.', error);
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'light'));
}

applyTheme(savedTheme === 'light' ? 'light' : 'dark');
themeToggle.hidden = false;
themeToggle.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);

  try {
    localStorage.setItem('theme', theme);
  } catch (error) {
    console.warn('Could not save the selected theme.', error);
  }
});

const controls = document.querySelector('.project-controls');
const filters = [...controls.querySelectorAll('[data-filter]')];
const count = controls.querySelector('.project-count');
const cards = [...document.querySelectorAll('.project-card')];

function filterProjects(selected) {
  const category = selected.dataset.filter;
  let visible = 0;

  for (const card of cards) {
    card.hidden = category !== 'all' && card.dataset.category !== category;
    if (!card.hidden) visible += 1;
  }

  for (const filter of filters) {
    filter.setAttribute('aria-pressed', String(filter === selected));
  }

  count.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
}

for (const filter of filters) {
  filter.addEventListener('click', () => filterProjects(filter));
}

filterProjects(filters[0]);
controls.hidden = false;

const sections = [...document.querySelectorAll('main > section[id]')];
const sectionTitles = sections.map(section =>
  section.dataset.navTitle ?? document.getElementById(section.getAttribute('aria-labelledby')).textContent.trim()
);
const rail = document.querySelector('.section-rail');
const railList = rail.querySelector('ol');
const railFill = rail.querySelector('.rail-spine span');
const scroller = document.scrollingElement;
const railLinks = sections.map((section, index) => {
  const item = document.createElement('li');
  const link = document.createElement('a');
  const label = document.createElement('span');

  section.tabIndex = -1;
  link.href = `#${section.id}`;
  link.setAttribute('aria-label', sectionTitles[index]);
  label.className = 'rail-label';
  label.setAttribute('aria-hidden', 'true');
  label.textContent = `${String(index + 1).padStart(2, '0')} ${sectionTitles[index]}`;
  link.append(label);
  item.append(link);
  railList.append(item);
  return link;
});

let activeLink;
let observedSection = sections[0];
let sectionObserver;
let progressFrame = 0;

function updateRail() {
  const maxScroll = scroller.scrollHeight - scroller.clientHeight;
  const scroll = scroller.scrollTop;
  const progress = maxScroll > 0 ? Math.max(0, Math.min(1, scroll / maxScroll)) : 0;
  railFill.style.setProperty('--scroll-progress', progress);

  const current = scroll <= 0 ? railLinks[0]
    : maxScroll - scroll <= 1 ? railLinks.at(-1)
      : railLinks[sections.indexOf(observedSection)];

  if (current !== activeLink) {
    activeLink?.removeAttribute('aria-current');
    current.setAttribute('aria-current', 'location');
    activeLink = current;
  }
}

function queueRailUpdate() {
  if (progressFrame) return;
  progressFrame = requestAnimationFrame(() => {
    progressFrame = 0;
    updateRail();
  });
}

function observeSections() {
  sectionObserver?.disconnect();
  const height = document.documentElement.clientHeight;
  const activationLine = Math.floor(height * 0.35);

  // Observe a narrow band rather than using visibility ratios for unequal section heights.
  sectionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) observedSection = entry.target;
    }
    queueRailUpdate();
  }, { rootMargin: `-${activationLine}px 0px -${height - activationLine - 1}px 0px` });

  for (const section of sections) sectionObserver.observe(section);
  queueRailUpdate();
}

window.addEventListener('scroll', queueRailUpdate, { passive: true });
window.addEventListener('resize', observeSections);
new ResizeObserver(queueRailUpdate).observe(document.querySelector('main'));
observeSections();
updateRail();
rail.hidden = false;

function playIntro() {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) {
    root.dataset.entrance = 'reduced';
    return;
  }

  const intro = document.querySelector('.boot-intro');
  const skip = intro.querySelector('.boot-skip');
  intro.querySelector('.boot-modules').textContent = `[${sectionTitles.join(' / ')}]`;
  let deadline;

  function finish(manual = false) {
    clearTimeout(deadline);
    motion.removeEventListener('change', onMotionChange);
    root.dataset.entrance = motion.matches ? 'reduced' : 'full';
    intro.close();

    if (manual) {
      const target = sections.find(section => `#${section.id}` === location.hash) ?? sections[0];
      target.focus({ preventScroll: true });
    }
  }

  function onMotionChange(event) {
    if (event.matches) finish();
  }

  intro.addEventListener('animationend', event => {
    if (event.target === intro && event.animationName === 'boot-exit') finish();
  });
  function dismiss(event) {
    event.preventDefault();
    finish(true);
  }

  intro.addEventListener('cancel', dismiss);
  intro.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss(event);
  });
  skip.addEventListener('click', () => finish(true));
  motion.addEventListener('change', onMotionChange);
  intro.showModal();
  deadline = setTimeout(finish, 1180);
}

playIntro();
