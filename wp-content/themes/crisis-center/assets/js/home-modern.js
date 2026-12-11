/* /home-modern/ : scroll reveals, count-up on the existing impact numbers,
   soft parallax on the two feature photos, and a faint cursor-follow glow
   in the hero (desktop, fine pointer only). Vanilla JS, no libraries.
   With prefers-reduced-motion nothing here runs and the page stays still. */
( function () {
	'use strict';
	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var root = document.documentElement;

	/* ---- Help dock: tuck it away only while the hero help card is visible ---- */
	var dock = document.querySelector( '.ccm-dock' );
	var help = document.querySelector( '.ccm-help' );
	if ( dock && help && 'IntersectionObserver' in window ) {
		dock.classList.add( 'is-tucked' );
		var head = document.querySelector( 'header.wp-block-template-part' );
		var top = head ? Math.round( head.getBoundingClientRect().height ) : 0;
		new IntersectionObserver( function ( entries ) {
			entries.forEach( function ( e ) { dock.classList.toggle( 'is-tucked', e.intersectionRatio > 0.6 ); } );
		}, { threshold: [ 0, 0.6, 1 ], rootMargin: '-' + top + 'px 0px 0px 0px' } ).observe( help );
	}

	function showAll() {
		Array.prototype.forEach.call( document.querySelectorAll( '[data-reveal]' ), function ( el ) { el.classList.add( 'is-in' ); } );
	}
	if ( reduced || ! ( 'IntersectionObserver' in window ) ) {
		showAll();
		return;
	}

	/* ---- Count-up: animates to the exact text already on the page ---- */
	function countUp( el ) {
		var final = el.textContent.trim();
		var target = parseInt( final.replace( /[^0-9]/g, '' ), 10 );
		if ( ! target ) { return; }
		var dur = 1800;
		var t0 = null;
		el.setAttribute( 'aria-label', final );
		function step( t ) {
			if ( t0 === null ) { t0 = t; }
			var k = Math.min( 1, ( t - t0 ) / dur );
			var eased = 1 - Math.pow( 1 - k, 3 );
			el.textContent = k < 1 ? Math.round( target * eased ).toLocaleString( 'en-US' ) : final;
			if ( k < 1 ) { requestAnimationFrame( step ); }
		}
		requestAnimationFrame( step );
	}

	/* ---- Reveals ---- */
	var io = new IntersectionObserver( function ( entries ) {
		entries.forEach( function ( e ) {
			if ( ! e.isIntersecting ) { return; }
			e.target.classList.add( 'is-in' );
			var n = e.target.querySelector( '[data-count]' );
			if ( n ) { countUp( n ); }
			io.unobserve( e.target );
		} );
	}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 } );
	Array.prototype.forEach.call( document.querySelectorAll( '[data-reveal]' ), function ( el ) { io.observe( el ); } );

	/* ---- Soft parallax (images move a few px slower than the page) ---- */
	var par = Array.prototype.slice.call( document.querySelectorAll( '[data-parallax]' ) );
	var ticking = false;
	function parallax() {
		ticking = false;
		var vh = window.innerHeight;
		par.forEach( function ( fig ) {
			var r = fig.getBoundingClientRect();
			if ( r.bottom < 0 || r.top > vh ) { return; }
			var f = parseFloat( fig.getAttribute( 'data-parallax' ) ) || 0.05;
			var offset = ( r.top + r.height / 2 - vh / 2 ) * f;
			var img = fig.querySelector( 'img' );
			if ( img ) { img.style.transform = 'translate3d(0,' + ( -offset - r.height * 0.07 ).toFixed( 1 ) + 'px,0)'; }
		} );
	}
	if ( par.length ) {
		window.addEventListener( 'scroll', function () { if ( ! ticking ) { ticking = true; requestAnimationFrame( parallax ); } }, { passive: true } );
		parallax();
	}

	/* ---- Cursor-follow glow in the hero (eased, desktop only) ---- */
	var hero = document.querySelector( '.ccm-hero' );
	if ( hero && window.matchMedia( '(hover: hover) and (pointer: fine)' ).matches ) {
		var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
		function loop() {
			cx += ( tx - cx ) * 0.08;
			cy += ( ty - cy ) * 0.08;
			hero.style.setProperty( '--mx', cx.toFixed( 1 ) + 'px' );
			hero.style.setProperty( '--my', cy.toFixed( 1 ) + 'px' );
			raf = ( Math.abs( tx - cx ) > 0.5 || Math.abs( ty - cy ) > 0.5 ) ? requestAnimationFrame( loop ) : null;
		}
		hero.addEventListener( 'pointermove', function ( e ) {
			var r = hero.getBoundingClientRect();
			tx = e.clientX - r.left;
			ty = e.clientY - r.top;
			if ( ! hero.classList.contains( 'is-glowing' ) ) { cx = tx; cy = ty; hero.classList.add( 'is-glowing' ); }
			if ( ! raf ) { raf = requestAnimationFrame( loop ); }
		} );
		hero.addEventListener( 'pointerleave', function () { hero.classList.remove( 'is-glowing' ); } );
	}

	root.classList.add( 'ccm-ready' );
} )();
