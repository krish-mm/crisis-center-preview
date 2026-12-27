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
	var phoneBar = window.matchMedia( '(max-width: 960px)' );
	if ( dock && help && 'IntersectionObserver' in window ) {
		dock.classList.add( 'is-tucked' );
		var head = document.querySelector( 'header.wp-block-template-part' );
		var top = head ? Math.round( head.getBoundingClientRect().height ) : 0;
		new IntersectionObserver( function ( entries ) {
			entries.forEach( function ( e ) { dock.classList.toggle( 'is-tucked', ! phoneBar.matches && e.intersectionRatio > 0.6 ); } );
		}, { threshold: [ 0, 0.6, 1 ], rootMargin: '-' + top + 'px 0px 0px 0px' } ).observe( help );
	}

	/* ---- Phones: "Talk to us" in the help bar (and "Other ways to get help") opens the support popup as a bottom sheet.
	   Also adds a "Text 988" option (sms:988) under the 988 call row, on this page only. ---- */
	( function () {
		if ( document.readyState === 'loading' ) { document.addEventListener( 'DOMContentLoaded', setup ); } else { setup(); }
		function setup() {
		var talk = document.querySelector( '.ccm-dock__talk' );
		// "Other ways to get help" under the hero help card also opens the menu (desktop too).
		var openers = Array.prototype.slice.call( document.querySelectorAll( '[data-cc-support-open]' ) );
		var root = document.querySelector( '.cc-support' );
		if ( ! openers.length || ! root ) { if ( talk ) { talk.hidden = true; } return; }
		var card = root.querySelector( '.cc-support__card' );
		var closeBtn = root.querySelector( '.cc-support__close' );
		var list = root.querySelector( '.cc-support__list' );
		var first = list && list.querySelector( 'li' );
		if ( first && ! list.querySelector( '.cc-support__call--text' ) ) {
			var li = document.createElement( 'li' );
			li.className = 'ccm-text-row';
			li.innerHTML = '<a class="cc-support__call cc-support__call--text" href="sms:988" aria-label="Text 988">' +
				'<span class="cc-support__icon"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></span>' +
				'<span class="cc-support__text"><span class="cc-support__name">988 Suicide &amp; Crisis Lifeline</span>' +
				'<span class="cc-support__num">Text 988</span></span>' +
				'<span class="cc-support__note">24/7</span></a>';
			first.parentNode.insertBefore( li, first.nextSibling );
		}
		function isOpen() { return ! card.hidden; }
		function sync() { openers.forEach( function ( b ) { b.setAttribute( 'aria-expanded', isOpen() ? 'true' : 'false' ); } ); }
		new MutationObserver( sync ).observe( card, { attributes: true, attributeFilter: [ 'hidden' ] } );
		openers.forEach( function ( talk ) { talk.addEventListener( 'click', function () {
			if ( isOpen() ) { closeBtn.click(); talk.focus(); return; }
			var launcher = root.querySelector( '.cc-support__launcher' );
			if ( launcher ) {
				var wasHidden = launcher.hidden;
				launcher.hidden = false;
				launcher.click();           // the popup's own open-from-launcher path
				launcher.hidden = wasHidden;
			}
			sync();
		} ); } );
		// Tap outside the sheet (and outside the bar) closes it, on phones only.
		document.addEventListener( 'click', function ( e ) {
			if ( ! phoneBar.matches || ! isOpen() ) { return; }
			if ( root.contains( e.target ) || ( dock && dock.contains( e.target ) ) ) { return; }
			if ( e.target.closest && e.target.closest( '[data-cc-support-open]' ) ) { return; } // its own button toggles it
			closeBtn.click();
		} );
		sync();
			}
	} )();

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
			var img = fig.querySelector( '.ccm-arch__layers' ) || fig.querySelector( 'img' );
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
