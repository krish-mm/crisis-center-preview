/* Home help bar (Elizabeth, Dec 21): the "We're here for you" menu never
   auto-opens here (support-popup.js is loaded with data-cc-support-autoopen="off").
   It opens from the "Other ways to get help" button under the hero help card,
   or from "Talk to us" in the bottom bar on phones. Clicking again, the X, or
   Escape closes it. Vanilla JS, no libraries. */
( function () {
	'use strict';
	function setup() {
		var root = document.querySelector( '.cc-support' );
		var openers = document.querySelectorAll( '[data-cc-support-open]' );
		if ( ! root || ! openers.length ) { return; }
		var card = root.querySelector( '.cc-support__card' );
		var closeBtn = root.querySelector( '.cc-support__close' );
		var launcher = root.querySelector( '.cc-support__launcher' );
		var lastOpener = null;

		function isOpen() { return ! card.hidden; }
		function sync() {
			Array.prototype.forEach.call( openers, function ( b ) { b.setAttribute( 'aria-expanded', isOpen() ? 'true' : 'false' ); } );
		}
		new MutationObserver( sync ).observe( card, { attributes: true, attributeFilter: [ 'hidden' ] } );

		Array.prototype.forEach.call( openers, function ( btn ) {
			btn.addEventListener( 'click', function () {
				if ( isOpen() ) { closeBtn.click(); return; }
				lastOpener = btn;
				// Use the popup's own open-from-launcher path (same as /home-modern/).
				var wasHidden = launcher.hidden;
				launcher.hidden = false;
				launcher.click();
				launcher.hidden = wasHidden;
				sync();
			} );
		} );
		// After closing with the X, return focus to the button that opened it.
		closeBtn.addEventListener( 'click', function () {
			if ( lastOpener && lastOpener.offsetParent !== null ) { lastOpener.focus(); }
			lastOpener = null;
		} );
		sync();
	}
	// support-popup.js builds the menu on DOMContentLoaded; run after it.
	if ( document.readyState === 'complete' ) { setup(); }
	else { window.addEventListener( 'load', setup ); }
} )();
