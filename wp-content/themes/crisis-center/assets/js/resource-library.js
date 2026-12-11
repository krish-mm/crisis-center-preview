/**
 * Resource Library — client-side search, multi-select filters, and pagination.
 */
( function () {
	'use strict';

	var PER_PAGE_BROWSE = 12;
	var PER_PAGE_CATEGORY = 12;

	function parseSlugs( value ) {
		return ( value || '' ).trim().split( /\s+/ ).filter( Boolean );
	}

	function initLibrary( root ) {
		var grid = root.querySelector( '.cc-resource-grid' );
		if ( ! grid ) {
			return;
		}

		var cards = Array.prototype.slice.call( grid.querySelectorAll( '.cc-resource-card' ) );
		var statusEl = root.querySelector( '.cc-resource-status' );
		var emptyEl = root.querySelector( '.cc-resource-empty' );
		var paginationEl = root.querySelector( '.cc-pagination' );
		var activeFiltersEl = root.querySelector( '.cc-active-filters' );
		var clearAllBtn = root.querySelector( '.cc-active-filters__clear' );
		var topicSlug = root.getAttribute( 'data-topic-filter' ) || '';
		var perPage = root.classList.contains( 'cc-category' ) ? PER_PAGE_CATEGORY : PER_PAGE_BROWSE;

		var state = {
			query: '',
			audience: [],
			focusArea: [],
			location: [],
			page: 1,
		};

		var filterGroups = Array.prototype.slice.call(
			root.querySelectorAll( '.cc-filter[data-filter-key]' )
		);

		function cardMatchesFilters( card ) {
			if ( topicSlug ) {
				var topics = parseSlugs( card.getAttribute( 'data-topic' ) );
				if ( topics.indexOf( topicSlug ) === -1 ) {
					return false;
				}
			}

			if ( state.query ) {
				var blob = card.getAttribute( 'data-search' ) || '';
				if ( blob.indexOf( state.query ) === -1 ) {
					return false;
				}
			}

			if ( state.audience.length ) {
				var audiences = parseSlugs( card.getAttribute( 'data-audience' ) );
				if ( ! state.audience.some( function ( slug ) { return audiences.indexOf( slug ) !== -1; } ) ) {
					return false;
				}
			}

			if ( state.focusArea.length ) {
				var focusAreas = parseSlugs( card.getAttribute( 'data-focus-area' ) );
				if ( ! state.focusArea.some( function ( slug ) { return focusAreas.indexOf( slug ) !== -1; } ) ) {
					return false;
				}
			}

			if ( state.location.length ) {
				var locations = parseSlugs( card.getAttribute( 'data-location' ) );
				if ( ! state.location.some( function ( slug ) { return locations.indexOf( slug ) !== -1; } ) ) {
					return false;
				}
			}

			return true;
		}

		function getVisibleCards() {
			return cards.filter( cardMatchesFilters );
		}

		function syncFilterCheckboxes() {
			filterGroups.forEach( function ( group ) {
				var key = group.getAttribute( 'data-filter-key' );
				var selected = state[ key ] || [];
				Array.prototype.forEach.call(
					group.querySelectorAll( 'input[type="checkbox"]' ),
					function ( input ) {
						input.checked = selected.indexOf( input.value ) !== -1;
					}
				);
			} );
		}

		function renderActiveFilters() {
			if ( ! activeFiltersEl ) {
				return;
			}

			activeFiltersEl.innerHTML = '';
			var chips = [];

			filterGroups.forEach( function ( group ) {
				var key = group.getAttribute( 'data-filter-key' );
				var label = group.getAttribute( 'data-filter-label' ) || key;
				( state[ key ] || [] ).forEach( function ( slug ) {
					var checkbox = group.querySelector( 'input[value="' + slug + '"]' );
					var name = checkbox ? checkbox.getAttribute( 'data-label' ) : slug;
					chips.push( { key: key, slug: slug, label: label + ': ' + name } );
				} );
			} );

			if ( ! chips.length ) {
				activeFiltersEl.hidden = true;
				if ( clearAllBtn ) {
					clearAllBtn.hidden = true;
				}
				return;
			}

			activeFiltersEl.hidden = false;
			if ( clearAllBtn ) {
				clearAllBtn.hidden = false;
			}

			chips.forEach( function ( chip ) {
				var button = document.createElement( 'button' );
				button.type = 'button';
				button.className = 'cc-active-filters__chip';
				button.setAttribute( 'data-key', chip.key );
				button.setAttribute( 'data-slug', chip.slug );
				button.innerHTML = chip.label + ' <span aria-hidden="true">&times;</span>';
				button.setAttribute( 'aria-label', 'Remove filter ' + chip.label );
				activeFiltersEl.appendChild( button );
			} );
		}

		function renderPagination( totalPages ) {
			if ( ! paginationEl ) {
				return;
			}

			if ( totalPages <= 1 ) {
				paginationEl.hidden = true;
				paginationEl.innerHTML = '';
				return;
			}

			paginationEl.hidden = false;
			paginationEl.innerHTML = '';

			for ( var page = 1; page <= totalPages; page++ ) {
				var link = document.createElement( 'button' );
				link.type = 'button';
				link.className = 'cc-pagination__page' + ( page === state.page ? ' is-current' : '' );
				link.textContent = String( page );
				link.setAttribute( 'data-page', String( page ) );
				if ( page === state.page ) {
					link.setAttribute( 'aria-current', 'page' );
				}
				paginationEl.appendChild( link );
			}
		}

		function announceStatus( visibleCount, totalMatching ) {
			if ( ! statusEl ) {
				return;
			}

			if ( totalMatching === 0 ) {
				statusEl.textContent = 'No resources match your search and filters.';
			} else {
				var start = ( state.page - 1 ) * perPage + 1;
				var end = Math.min( state.page * perPage, totalMatching );
				statusEl.textContent = 'Showing ' + start + '–' + end + ' of ' + totalMatching + ' resources.';
			}
		}

		function setCardExpanded( card, expanded ) {
			var toggle = card.querySelector( '.cc-resource-card__toggle' );
			var detail = card.querySelector( '.cc-resource-card__detail' );
			var closeBtn = card.querySelector( '.cc-resource-card__close' );
			if ( ! toggle || ! detail ) {
				return;
			}
			card.classList.toggle( 'is-expanded', expanded );
			toggle.setAttribute( 'aria-expanded', expanded ? 'true' : 'false' );
			detail.setAttribute( 'aria-hidden', expanded ? 'false' : 'true' );
			if ( expanded ) {
				detail.removeAttribute( 'inert' );
			} else {
				detail.setAttribute( 'inert', '' );
			}
			if ( closeBtn ) {
				closeBtn.setAttribute( 'aria-hidden', expanded ? 'false' : 'true' );
				if ( expanded ) {
					closeBtn.removeAttribute( 'tabindex' );
				} else {
					closeBtn.setAttribute( 'tabindex', '-1' );
				}
			}
		}

		function collapseCard( card ) {
			setCardExpanded( card, false );
		}

		function restoreScrollAnchor( anchor, anchorTop ) {
			if ( ! anchor || anchorTop === null ) {
				return;
			}

			var delta = anchor.getBoundingClientRect().top - anchorTop;
			if ( delta !== 0 ) {
				window.scrollBy( 0, delta );
			}
		}

		function apply( options ) {
			options = options || {};
			var preserveAnchor = options.preserveScrollAnchor || null;
			var anchorTop = preserveAnchor ? preserveAnchor.getBoundingClientRect().top : null;

			var matching = getVisibleCards();
			var totalMatching = matching.length;
			var totalPages = Math.max( 1, Math.ceil( totalMatching / perPage ) );

			if ( state.page > totalPages ) {
				state.page = totalPages;
			}

			cards.forEach( function ( card ) {
				card.hidden = true;
				collapseCard( card );
			} );

			var pageStart = ( state.page - 1 ) * perPage;
			var pageCards = matching.slice( pageStart, pageStart + perPage );
			pageCards.forEach( function ( card ) {
				card.hidden = false;
			} );

			if ( emptyEl ) {
				emptyEl.hidden = totalMatching > 0;
			}

			renderPagination( totalPages );
			renderActiveFilters();
			announceStatus( pageCards.length, totalMatching );

			restoreScrollAnchor( preserveAnchor, anchorTop );
			if ( preserveAnchor ) {
				window.requestAnimationFrame( function () {
					restoreScrollAnchor( preserveAnchor, anchorTop );
				} );
			}
		}

		function readFiltersFromUI() {
			filterGroups.forEach( function ( group ) {
				var key = group.getAttribute( 'data-filter-key' );
				state[ key ] = [];
				Array.prototype.forEach.call(
					group.querySelectorAll( 'input[type="checkbox"]:checked' ),
					function ( input ) {
						state[ key ].push( input.value );
					}
				);
			} );
		}

		function toggleDropdown( group, open ) {
			var panel = group.querySelector( '.cc-filter__panel' );
			var trigger = group.querySelector( '.cc-filter__trigger' );
			if ( ! panel || ! trigger ) {
				return;
			}
			var isOpen = typeof open === 'boolean' ? open : panel.hidden;
			panel.hidden = isOpen;
			trigger.setAttribute( 'aria-expanded', isOpen ? 'false' : 'true' );
		}

		filterGroups.forEach( function ( group ) {
			var trigger = group.querySelector( '.cc-filter__trigger' );
			var panel = group.querySelector( '.cc-filter__panel' );

			if ( trigger && panel ) {
				trigger.addEventListener( 'click', function () {
					toggleDropdown( group, ! panel.hidden );
				} );
			}

			group.addEventListener( 'change', function () {
				readFiltersFromUI();
				state.page = 1;
				apply();
			} );
		} );

		document.addEventListener( 'click', function ( event ) {
			filterGroups.forEach( function ( group ) {
				if ( ! group.contains( event.target ) ) {
					toggleDropdown( group, true );
				}
			} );
		} );

		if ( activeFiltersEl ) {
			activeFiltersEl.addEventListener( 'click', function ( event ) {
				var chip = event.target.closest( '.cc-active-filters__chip' );
				if ( ! chip ) {
					return;
				}
				var key = chip.getAttribute( 'data-key' );
				var slug = chip.getAttribute( 'data-slug' );
				state[ key ] = ( state[ key ] || [] ).filter( function ( value ) {
					return value !== slug;
				} );
				syncFilterCheckboxes();
				state.page = 1;
				apply();
			} );
		}

		if ( clearAllBtn ) {
			clearAllBtn.addEventListener( 'click', function () {
				state.audience = [];
				state.focusArea = [];
				state.location = [];
				syncFilterCheckboxes();
				state.page = 1;
				apply();
			} );
		}

		cards.forEach( function ( card ) {
			var toggle = card.querySelector( '.cc-resource-card__toggle' );
			var closeBtn = card.querySelector( '.cc-resource-card__close' );

			if ( toggle ) {
				toggle.addEventListener( 'click', function () {
					var open = toggle.getAttribute( 'aria-expanded' ) === 'true';
					setCardExpanded( card, ! open );
				} );
			}

			if ( closeBtn ) {
				closeBtn.addEventListener( 'click', function () {
					collapseCard( card );
					if ( toggle ) {
						toggle.focus();
					}
				} );
			}
		} );

		root.addEventListener( 'keydown', function ( event ) {
			if ( event.key !== 'Escape' ) {
				return;
			}
			var openCard = event.target.closest( '.cc-resource-card.is-expanded' );
			if ( ! openCard || ! root.contains( openCard ) ) {
				return;
			}
			collapseCard( openCard );
			var toggle = openCard.querySelector( '.cc-resource-card__toggle' );
			if ( toggle ) {
				toggle.focus();
			}
		} );

		if ( paginationEl ) {
			paginationEl.addEventListener( 'click', function ( event ) {
				var pageBtn = event.target.closest( '.cc-pagination__page' );
				if ( ! pageBtn ) {
					return;
				}
				var nextPage = parseInt( pageBtn.getAttribute( 'data-page' ), 10 ) || 1;
				if ( nextPage === state.page ) {
					return;
				}
				state.page = nextPage;
				apply( { preserveScrollAnchor: paginationEl } );
			} );
		}

		apply();
	}

	function init() {
		var sections = document.querySelectorAll( '.cc-browse[data-resource-library], .cc-category[data-resource-library]' );
		Array.prototype.forEach.call( sections, initLibrary );
	}

	if ( document.readyState !== 'loading' ) {
		init();
	} else {
		document.addEventListener( 'DOMContentLoaded', init );
	}
} )();
