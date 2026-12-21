/* Homepage "Our Impact in 2025": count-up on the existing stat numbers,
   same easing and timing as /home-modern/. Numbers and colors are unchanged;
   with prefers-reduced-motion (or no IntersectionObserver) the final numbers just stay. */
( function () {
	'use strict';

	var nums = Array.prototype.slice.call( document.querySelectorAll( '.cc-impact .cc-stat__number' ) );
	if ( ! nums.length ) { return; }
	if ( window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches || ! ( 'IntersectionObserver' in window ) ) { return; }

	function countUp( el ) {
		var final = el.getAttribute( 'data-final' );
		var target = parseInt( final.replace( /[^0-9]/g, '' ), 10 );
		if ( ! target ) { el.textContent = final; return; }
		var dur = 1800;
		var t0 = null;
		function step( t ) {
			if ( t0 === null ) { t0 = t; }
			var k = Math.min( 1, ( t - t0 ) / dur );
			var eased = 1 - Math.pow( 1 - k, 3 );
			el.textContent = k < 1 ? Math.round( target * eased ).toLocaleString( 'en-US' ) : final;
			if ( k < 1 ) {
				requestAnimationFrame( step );
			} else {
				el.style.minWidth = '';
			}
		}
		requestAnimationFrame( step );
	}

	var io = new IntersectionObserver( function ( entries ) {
		entries.forEach( function ( e ) {
			if ( ! e.isIntersecting ) { return; }
			io.unobserve( e.target );
			countUp( e.target );
		} );
	}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 } );

	nums.forEach( function ( el ) {
		el.setAttribute( 'data-final', el.textContent.trim() );
		// Hold the final width so the layout doesn't shift while the digits grow.
		el.style.display = 'inline-block';
		el.style.minWidth = el.getBoundingClientRect().width + 'px';
		el.textContent = '0';
		io.observe( el );
	} );
} )();
