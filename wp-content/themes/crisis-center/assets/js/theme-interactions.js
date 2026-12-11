(function () {
	'use strict';

	function initCarousels() {
		document.querySelectorAll('.cc-services__row').forEach(function (row) {
			var track = row.querySelector('.cc-services__track');
			if (!track || track.dataset.carouselInit === '1') {
				return;
			}
			track.dataset.carouselInit = '1';

			var section = row.closest('.cc-services-carousel-wrapper');
			var paginationEl = section ? section.querySelector('.cc-pagination') : null;
			var cards = track.querySelectorAll('.cc-card');
			var dots = [];

			function getStep() {
				var card = track.querySelector('.cc-card');
				var styles = getComputedStyle(track);
				var gap = parseFloat(styles.columnGap || styles.gap) || 0;
				return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
			}

			// Only as many dots as there are reachable scroll stops — with N cards
			// and V visible at once (V=1 on mobile, V=3 on desktop), the arrows can
			// only stop at N - V + 1 positions, so extra per-card dots would be dead ends
			function buildDots() {
				if (!paginationEl || !cards.length) {
					return;
				}
				var step = getStep();
				var visibleCount = step > 0 ? Math.max(1, Math.round(track.clientWidth / step)) : 1;
				var dotsCount = Math.max(1, cards.length - visibleCount + 1);

				paginationEl.innerHTML = '';
				dots = [];
				for (var i = 0; i < dotsCount; i++) {
					(function (index) {
						var dot = document.createElement('span');
						dot.className = 'cc-pagination__dot';
						if (index === 0) {
							dot.classList.add('cc-pagination__dot--active');
						}
						dot.addEventListener('click', function () {
							track.scrollTo({ left: index * step, behavior: 'smooth' });
						});
						paginationEl.appendChild(dot);
						dots.push(dot);
					})(i);
				}
			}

			buildDots();

			function scrollStep(direction) {
				track.scrollBy({ left: direction * getStep(), behavior: 'smooth' });
			}

			var prevBtn = row.querySelector('.cc-scroll-btn--prev');
			var nextBtn = row.querySelector('.cc-scroll-btn--next');

			var resizeTimer;
			window.addEventListener('resize', function () {
				clearTimeout(resizeTimer);
				resizeTimer = setTimeout(buildDots, 150);
			});

			function updateDots() {
				if (dots.length) {
					var card = track.querySelector('.cc-card');
					if (card) {
						var styles = getComputedStyle(track);
						var gap = parseFloat(styles.columnGap || styles.gap) || 0;
						var step = card.getBoundingClientRect().width + gap;
						var index = step > 0 ? Math.round(track.scrollLeft / step) : 0;
						index = Math.max(0, Math.min(index, dots.length - 1));
						dots.forEach(function (dot, i) {
							dot.classList.toggle('cc-pagination__dot--active', i === index);
						});
					}
				}

				var maxScroll = track.scrollWidth - track.clientWidth;
				if (prevBtn) {
					prevBtn.classList.toggle('is-scroll-hidden', track.scrollLeft <= 1);
				}
				if (nextBtn) {
					nextBtn.classList.toggle('is-scroll-hidden', track.scrollLeft >= maxScroll - 1);
				}
			}

			row.querySelectorAll('.cc-scroll-btn').forEach(function (btn) {
				btn.addEventListener('click', function () {
					var dir = btn.classList.contains('cc-scroll-btn--prev') ? -1 : 1;
					scrollStep(dir);
				});
			});

			track.addEventListener('scroll', updateDots, { passive: true });
			updateDots();
		});
	}

	function initSlideshows() {
		document.querySelectorAll('.cc-slideshow__stage').forEach(function (stage) {
			if (stage.dataset.slideshowInit === '1') {
				return;
			}
			stage.dataset.slideshowInit = '1';

			var slides = stage.querySelectorAll('.cc-slideshow__slide');
			if (slides.length < 2) {
				return;
			}

			/* Figma "First" state features the primary slide; ring rotates from there. */
			var active = 0;

			function applySlots() {
				var featuredIndex = (active + 3) % slides.length;
				slides.forEach(function (slide, i) {
					var slot = (i - featuredIndex + slides.length) % slides.length;
					slide.setAttribute('data-slot', String(slot));
				});
				stage.setAttribute('data-active', String(active));
			}

			applySlots();

			window.setInterval(function () {
				active = (active + 1) % slides.length;
				applySlots();
			}, 5000);
		});
	}

	function onReady() {
		initCarousels();
		initSlideshows();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', onReady);
	} else {
		onReady();
	}
})();
