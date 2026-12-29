// The top bar: the Menu button on phones and tablets, and the page you are on lit in the list
(function () {
  const bar = document.querySelector('.nav'), btn = bar.querySelector('.menu');
  const set = on => { bar.classList.toggle('open', on); btn.setAttribute('aria-expanded', on); };
  btn.addEventListener('click', () => set(!bar.classList.contains('open')));
  document.addEventListener('click', e => { if (!bar.contains(e.target) || e.target.closest('.links a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  const page = location.pathname.split('/').pop() || 'index.html';
  bar.querySelectorAll('.links a').forEach(a => { if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page'); });
})();
