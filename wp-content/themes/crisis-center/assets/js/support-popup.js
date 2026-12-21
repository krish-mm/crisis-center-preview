/* Site-wide "We're here for you" popup: a small chat-style card with tap-to-call
   buttons for the crisis numbers already listed on the site. It is not a live chat:
   no typing indicator, no agent, no text input. Vanilla JS, no libraries.
   Every number and hour below appears in the site's own content (see comments). */
( function () {
	'use strict';

	var KEY = 'ccSupportPopupClosed';
	var DELAY = 3500;
	// Phones and portrait tablets (60em = 960px, where /home-modern/ stacks; Home stacks at 768px):
	// never auto-open; start collapsed as the heart launcher. Desktop above 960px is unchanged.
	var phone = window.matchMedia( '(max-width: 60em)' );

	// Numbers as linked on the site: crisis line bar (tel:+12053237777, tel:+12053237273, tel:988),
	// /youth-talk-line/ (tel:+12053285465), /senior-talk-line/ (tel:+12053288255).
	var LINES = [
		{ name: '988 Suicide & Crisis Lifeline', number: 'Call or text 988', tel: '988', label: 'Call 988', note: '24/7', primary: true },
		{ name: 'Crisis & Suicide Line', number: '205-323-7777', tel: '+12053237777', label: 'Call the Crisis & Suicide Line at 205-323-7777', note: '24/7' },
		{ name: 'Rape Response', number: '205-323-7273', tel: '+12053237273', label: 'Call Rape Response at 205-323-7273', note: '24/7' },
		{ name: 'Youth Talk Line', number: '205-328-5465', tel: '+12053285465', label: 'Call the Youth Talk Line at 205-328-5465', note: [ 'Ages 6–18', '3–10 PM daily' ] },
		// /senior-talk-line/ (tel:+12053288255). The site gives no hours for this line, so no note.
		{ name: 'Senior Talk Line', number: '205-328-8255', tel: '+12053288255', label: 'Call the Senior Talk Line at 205-328-8255', note: '' }
	];

	var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
	var PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.4 11.4 0 0 0 .57 3.6 1 1 0 0 1-.25 1z"/></svg>';

	function store( get, val ) {
		try {
			if ( get ) { return window.sessionStorage.getItem( KEY ); }
			window.sessionStorage.setItem( KEY, val );
		} catch ( e ) { return null; }
	}

	function esc( s ) {
		return String( s ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( /"/g, '&quot;' );
	}

	function build() {
		var root = document.createElement( 'div' );
		root.className = 'cc-support';
		root.setAttribute( 'data-cc-support', '' );

		var items = LINES.map( function ( l ) {
			return '<li><a class="cc-support__call' + ( l.primary ? ' cc-support__call--primary' : '' ) + '" href="tel:' + esc( l.tel ) + '" aria-label="' + esc( l.label ) + '">' +
				'<span class="cc-support__icon">' + PHONE + '</span>' +
				'<span class="cc-support__text"><span class="cc-support__name">' + esc( l.name ) + '</span>' +
				'<span class="cc-support__num">' + esc( l.number ) + '</span></span>' +
				'<span class="cc-support__note">' + ( Array.isArray( l.note ) ? l.note : [ l.note ] ).map( esc ).join( '<br>' ) + '</span></a></li>';
		} ).join( '' );

		root.innerHTML =
			'<div class="cc-support__card" id="cc-support-card" role="dialog" aria-modal="false" aria-labelledby="cc-support-title" aria-describedby="cc-support-lead" hidden>' +
				'<div class="cc-support__head">' +
					'<span class="cc-support__avatar">' + HEART + '</span>' +
					'<p class="cc-support__title" id="cc-support-title">We\'re here for you</p>' +
					'<button type="button" class="cc-support__close" aria-label="Close the We\'re here for you popup">' +
						'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>' +
					'</button>' +
				'</div>' +
				'<div class="cc-support__body">' +
					'<p class="cc-support__lead" id="cc-support-lead">Talk to someone now. Tap a number to call.</p>' +
					'<ul class="cc-support__list">' + items + '</ul>' +
					'<p class="cc-support__foot">Free and confidential.</p>' +
				'</div>' +
			'</div>' +
			'<button type="button" class="cc-support__launcher" aria-controls="cc-support-card" aria-expanded="false" aria-label="We\'re here for you: show crisis phone numbers" hidden>' +
				HEART +
			'</button>';
		document.body.appendChild( root );
		return root;
	}

	function init() {
		var root = build();
		var card = root.querySelector( '.cc-support__card' );
		var launcher = root.querySelector( '.cc-support__launcher' );
		var closeBtn = root.querySelector( '.cc-support__close' );
		var timer = null;
		var autoWanted = false;   // auto-open is due, but may be waiting for a clear spot
		var autoOpened = false;   // the card was opened automatically at least once
		var userOpened = false;   // the visitor opened it from the launcher
		var dismissed = false;
		var collapsed = false;    // phone: showing the launcher instead of auto-opening
		var tag = document.getElementById( 'cc-support-popup-js' );
		var noAuto = !! tag && tag.getAttribute( 'data-cc-support-autoopen' ) === 'off';

		function rectsOverlap( a, b, pad ) {
			return a.left < b.right + pad && b.left < a.right + pad && a.top < b.bottom + pad && b.top < a.bottom + pad;
		}

		// Elements the popup must never cover: the sticky header and the page's own call links / header buttons.
		function blockers( withCards ) {
			var list = [];
			var header = document.querySelector( 'header.wp-block-template-part' );
			if ( header ) { list.push( header ); }
			Array.prototype.forEach.call( document.querySelectorAll( 'a[href^="tel:"], .header-cta a, .quick-exit a' ), function ( el ) {
				if ( ! root.contains( el ) ) { list.push( el ); }
			} );
			// The cards that hold the page's call buttons (hero help card, crisis-line bar) count too,
			// so the launcher doesn't sit on top of them.
			if ( ! withCards ) { return list; }
			Array.prototype.forEach.call( document.querySelectorAll( 'a[href^="tel:"]' ), function ( el ) {
				var box = ! root.contains( el ) && el.closest( '.cc-help-card, .cc-crisis-bar, .ccm-help, .ccm-dock' );
				if ( box && list.indexOf( box ) === -1 ) { list.push( box ); }
			} );
			return list;
		}

		// Move the launcher up from its corner spot until it no longer covers the header or a call button.
		function placeLauncher() {
			root.style.removeProperty( '--cc-support-lift' );
			if ( launcher.hidden ) { return; }
			var base = launcher.getBoundingClientRect();
			var limit = base.bottom - 8;
			var header = document.querySelector( 'header.wp-block-template-part' );
			if ( header ) { limit = header.getBoundingClientRect().bottom + base.height + 8; }
			var lift = 0;
			for ( var i = 0; i < 12 && coversBlocker( launcher, true ); i++ ) {
				var r = launcher.getBoundingClientRect();
				var need = 0;
				blockers( true ).forEach( function ( b ) {
					var q = b.getBoundingClientRect();
					if ( q.width && q.height && q.bottom > 0 && q.top < window.innerHeight && rectsOverlap( r, q, 6 ) ) {
						need = Math.max( need, r.bottom - q.top + 10 );
					}
				} );
				if ( ! need ) { break; }
				lift += need;
				if ( r.bottom - need < limit ) { lift = -1; break; } // no clear spot: keep it hidden for now
				root.style.setProperty( '--cc-support-lift', lift + 'px' );
			}
			if ( lift < 0 ) {
				root.style.removeProperty( '--cc-support-lift' );
				launcher.hidden = true;
			}
		}

		function coversBlocker( el, withCards ) {
			var r = el.getBoundingClientRect();
			if ( ! r.width || ! r.height ) { return false; }
			return blockers( withCards ).some( function ( b ) {
				var q = b.getBoundingClientRect();
				return q.width && q.height && q.bottom > 0 && q.top < window.innerHeight && rectsOverlap( r, q, 6 );
			} );
		}

		function cardWouldCover() {
			var wasHidden = card.hidden;
			var vis = card.style.visibility;
			card.style.visibility = 'hidden';
			card.hidden = false;
			var hit = coversBlocker( card );
			card.hidden = wasHidden;
			card.style.visibility = vis;
			return hit;
		}

		function updateLauncher() {
			if ( ! card.hidden ) { launcher.hidden = true; return; }
			if ( noAuto ) { launcher.hidden = true; return; }
			// Show the launcher once the popup has been closed, or while the auto-open waits for a clear spot.
			var show = dismissed || autoWanted || collapsed;
			launcher.hidden = ! show;
			placeLauncher(); // lifts the launcher if the corner spot covers a call button; hides it if no clear spot
		}

		function showCard( focusClose ) {
			root.style.removeProperty( '--cc-support-lift' );
			collapsed = false;
			card.hidden = false;
			launcher.hidden = true;
			launcher.setAttribute( 'aria-expanded', 'true' );
			// Restart the slide-up even if it was opened before.
			root.classList.remove( 'is-open' );
			void card.offsetWidth;
			root.classList.add( 'is-open' );
			if ( focusClose ) { closeBtn.focus(); }
		}

		function open( fromLauncher ) {
			if ( fromLauncher ) { userOpened = true; }
			autoWanted = false;
			showCard( fromLauncher );
		}

		function tryAutoOpen() {
			if ( dismissed || ! autoWanted ) { return; }
			if ( cardWouldCover() ) { updateLauncher(); return; }
			autoWanted = false;
			autoOpened = true;
			showCard( false );
		}

		function close() {
			if ( timer ) { clearTimeout( timer ); timer = null; }
			var hadFocus = card.contains( document.activeElement );
			dismissed = true;
			autoWanted = false;
			root.classList.remove( 'is-open' );
			card.hidden = true;
			launcher.setAttribute( 'aria-expanded', 'false' );
			store( false, '1' );
			updateLauncher();
			if ( hadFocus ) {
				if ( ! launcher.hidden ) { launcher.focus(); } else { document.body.focus(); }
			}
		}

		// On scroll/resize: keep the launcher off the page's call buttons; open a waiting popup
		// once its spot is clear; tuck away an auto-opened card if scrolling brings a call button under it.
		var ticking = false;
		function onMove() {
			if ( ticking ) { return; }
			ticking = true;
			requestAnimationFrame( function () {
				ticking = false;
				if ( autoWanted ) { tryAutoOpen(); }
				if ( ! card.hidden && autoOpened && ! userOpened && coversBlocker( card ) ) {
					root.classList.remove( 'is-open' );
					card.hidden = true;
					launcher.setAttribute( 'aria-expanded', 'false' );
					autoWanted = true;
				}
				updateLauncher();
			} );
		}
		window.addEventListener( 'scroll', onMove, { passive: true } );
		window.addEventListener( 'resize', onMove );

		closeBtn.addEventListener( 'click', close );
		launcher.addEventListener( 'click', function () { open( true ); } );
		document.addEventListener( 'keydown', function ( e ) {
			if ( e.key === 'Escape' && ! card.hidden ) { close(); }
		} );

		// Pages can turn the auto-open off (data-cc-support-autoopen="off" on the script tag):
		// the menu then opens only from a button, and the floating heart launcher is not shown.
		if ( noAuto ) {
			launcher.hidden = true;
		} else if ( store( true ) === '1' ) {
			dismissed = true;
			updateLauncher();
		} else {
			timer = setTimeout( function () {
				timer = null;
				if ( phone.matches ) {
					collapsed = true;
					updateLauncher();
					return;
				}
				autoWanted = true;
				tryAutoOpen();
			}, DELAY );
		}
		// Rotating or resizing across the phone breakpoint before anything opened.
		function onBreakpoint() {
			if ( dismissed || userOpened || ! card.hidden ) { return; }
			if ( phone.matches && autoWanted ) {
				autoWanted = false;
				collapsed = true;
				updateLauncher();
			}
		}
		if ( phone.addEventListener ) { phone.addEventListener( 'change', onBreakpoint ); }
		// Images/fonts can shift the layout after load.
		window.addEventListener( 'load', onMove );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', init );
	} else {
		init();
	}
} )();
