/** Browse-by-Topic carousel — wires prev/next arrows to the scroll-snap track. */
( function () {
	'use strict';

	function initCarousel( root ) {
		var track = root.querySelector( '.cc-topics__grid' );
		var viewport = root.querySelector( '.cc-topics__viewport' );
		var prev = root.querySelector( '.cc-topics__nav--prev' );
		var next = root.querySelector( '.cc-topics__nav--next' );

		if ( ! track || ! prev || ! next ) {
			return;
		}

		function stepSize() {
			if ( viewport ) {
				return viewport.clientWidth;
			}
			var card = track.querySelector( '.cc-topic' );
			var gap = parseFloat( window.getComputedStyle( track ).columnGap ) || 0;
			var width = card ? card.getBoundingClientRect().width : track.clientWidth;
			return width + gap;
		}

		function scrollByStep( direction ) {
			track.scrollBy( { left: direction * stepSize(), behavior: 'smooth' } );
		}

		function syncButtons() {
			var maxScroll = track.scrollWidth - track.clientWidth;
			prev.disabled = track.scrollLeft <= 2;
			next.disabled = track.scrollLeft >= maxScroll - 2;
		}

		prev.addEventListener( 'click', function () {
			scrollByStep( -1 );
		} );
		next.addEventListener( 'click', function () {
			scrollByStep( 1 );
		} );

		track.addEventListener( 'scroll', syncButtons, { passive: true } );
		window.addEventListener( 'resize', syncButtons );
		syncButtons();
	}

	function init() {
		var carousels = document.querySelectorAll( '[data-cc-carousel]' );
		Array.prototype.forEach.call( carousels, initCarousel );
	}

	if ( document.readyState !== 'loading' ) {
		init();
	} else {
		document.addEventListener( 'DOMContentLoaded', init );
	}
} )();
