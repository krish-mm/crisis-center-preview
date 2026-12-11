/* /home-animated/ : scroll reveals, count-up on the existing impact numbers,
   gentle hero parallax, and a muted looping story video. Vanilla JS, no libraries.
   With prefers-reduced-motion nothing here animates: the page stays in its final, still state. */
( function () {
	'use strict';
	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var wide = window.matchMedia( '(min-width: 782px)' );
	var conn = navigator.connection || {};
	var saveData = !! conn.saveData;

	/* ---- Story video: desktop only, muted, looping, plays while visible ---- */
	var box = document.querySelector( '.cc-story-video' );
	var video = box && box.querySelector( 'video' );
	function setupVideo() {
		if ( ! video || reduced || saveData || ! wide.matches || ! ( 'IntersectionObserver' in window ) ) { return; }
		var loaded = false;
		var vio = new IntersectionObserver( function ( entries ) {
			entries.forEach( function ( e ) {
				if ( e.isIntersecting ) {
					if ( ! loaded ) {
						loaded = true;
						video.muted = true;
						Array.prototype.forEach.call( video.querySelectorAll( 'source[data-src]' ), function ( s ) { s.src = s.getAttribute( 'data-src' ); } );
						video.load();
					}
					var pr = video.play();
					if ( pr && pr.catch ) { pr.catch( function () {} ); }
				} else if ( loaded ) {
					video.pause();
				}
			} );
		}, { threshold: 0.25 } );
		video.addEventListener( 'playing', function () { box.classList.add( 'is-playing' ); } );
		vio.observe( box );
	}
	setupVideo();

	if ( reduced ) { return; }

	/* ---- Scroll reveals ---- */
	var groups = [
		[ '.cc-cta-bar .wp-block-buttons', 'fade' ],
		[ '.cc-services > *', '' ],
		[ '.cc-impact__intro > *', '' ],
		[ '.cc-impact__stats-heading', '' ],
		[ '.cc-stat', '', 70 ],
		[ '.cc-story__media', 'left' ],
		[ '.cc-story__content > *', '', 90 ],
		[ '.cc-join__intro > *', '', 90 ],
		[ '.cc-join-card', '', 130 ],
		[ '.cc-partners__strip', 'fade' ]
	];
	var targets = [];
	groups.forEach( function ( g ) {
		var list = document.querySelectorAll( '.cc-home-animated ' + g[ 0 ] );
		Array.prototype.forEach.call( list, function ( el, i ) {
			el.setAttribute( 'data-reveal', g[ 1 ] );
			if ( g[ 2 ] ) { el.style.setProperty( '--rd', ( ( i % 4 ) * g[ 2 ] ) + 'ms' ); }
			targets.push( el );
		} );
	} );

	/* ---- Count-up: only the numbers already on the page ---- */
	function countUp( el ) {
		var finalText = el.textContent;
		var target = parseInt( finalText.replace( /[^0-9]/g, '' ), 10 );
		if ( ! target || finalText.replace( /[0-9,]/g, '' ).trim() ) { return; }
		var start = null, dur = 1500;
		el.style.minWidth = el.getBoundingClientRect().width + 'px';
		function tick( t ) {
			if ( start === null ) { start = t; }
			var k = Math.min( 1, ( t - start ) / dur );
			var eased = 1 - Math.pow( 1 - k, 3 );
			el.textContent = Math.round( target * eased ).toLocaleString( 'en-US' );
			if ( k < 1 ) { requestAnimationFrame( tick ); } else { el.textContent = finalText; }
		}
		el.textContent = '0';
		requestAnimationFrame( tick );
	}

	if ( 'IntersectionObserver' in window ) {
		var io = new IntersectionObserver( function ( entries ) {
			entries.forEach( function ( e ) {
				if ( ! e.isIntersecting ) { return; }
				var el = e.target;
				el.classList.add( 'is-in' );
				var num = el.querySelector && el.querySelector( '.cc-stat__number' );
				if ( num ) { countUp( num ); }
				io.unobserve( el );
			} );
		}, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' } );
		targets.forEach( function ( el ) { io.observe( el ); } );
	} else {
		targets.forEach( function ( el ) { el.classList.add( 'is-in' ); } );
	}

	/* ---- Gentle hero parallax (desktop only) ---- */
	var hands = document.querySelector( '.cc-hands' );
	if ( hands ) {
		var ticking = false;
		var update = function () {
			ticking = false;
			if ( ! wide.matches ) { hands.style.removeProperty( '--cc-py' ); return; }
			var y = Math.min( window.scrollY, 900 );
			hands.style.setProperty( '--cc-py', ( y * 0.05 ).toFixed( 1 ) + 'px' );
		};
		window.addEventListener( 'scroll', function () {
			if ( ! ticking ) { ticking = true; requestAnimationFrame( update ); }
		}, { passive: true } );
	}
} )();
