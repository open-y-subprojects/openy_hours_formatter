/* global moment -- provided by the openy_system/moment library */

(function (once) {

  "use strict";

  /**
   * Sets or clears the `hidden` class on every element.
   */
  function setHidden(elements, hidden) {
    elements.forEach(function (element) {
      element.classList.toggle('hidden', hidden);
    });
  }

  /**
   * Finds `selector` inside each element (descendants only).
   */
  function findWithin(elements, selector) {
    return elements.flatMap(function (element) {
      return Array.from(element.querySelectorAll(selector));
    });
  }

  /**
   * Finds `selector` inside the parent of each element (the parents' descendants).
   */
  function findInParents(elements, selector) {
    return elements.flatMap(function (element) {
      return Array.from(element.parentElement.querySelectorAll(selector));
    });
  }

  /**
   * Shows the branch hours of the today-hours block that holds the link.
   */
  function showBranchHours(showLink) {
    setHidden([showLink], true);
    const hideLinks = findWithin([showLink.parentElement], '.hide-link');
    setHidden(hideLinks, false);
    setHidden(findInParents(hideLinks, '.branch-hours'), false);
  }

  /**
   * Hides the branch hours of the today-hours block that holds the link.
   */
  function hideBranchHours(hideLink) {
    setHidden([hideLink], true);
    const showLinks = findWithin([hideLink.parentElement], '.show-link');
    setHidden(showLinks, false);
    setHidden(findInParents(showLinks, '.branch-hours'), true);
  }

  /**
   * Sets the text of every element; undefined leaves them as they are.
   */
  function setText(elements, text) {
    if (text === undefined) {
      return;
    }
    elements.forEach(function (element) {
      element.textContent = text;
    });
  }

  /**
   * Whether the node is a popup of the leaflet map.
   */
  function isLeafletPopup(node) {
    return node.nodeType === Node.ELEMENT_NODE && node.classList && node.classList.contains('leaflet-popup');
  }

  /**
   * Attaches behaviors to the leaflet popups that are added to the page.
   */
  function observeLeafletPopups(settings) {
    const observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (isLeafletPopup(node)) {
            Drupal.attachBehaviors(node, settings);
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  Drupal.behaviors.openy_hours_formatter = {
    attach: function (context, settings) {
      once('today-hours-show-link', '.today-hours .show-link').forEach(function (link) {
        link.addEventListener('click', function (e) {
          e.preventDefault();
          showBranchHours(link);
        });
      });
      once('today-hours-hide-link', '.today-hours .hide-link').forEach(function (link) {
        link.addEventListener('click', function (e) {
          e.preventDefault();
          hideBranchHours(link);
        });
      });
    }
  };

  // Applied show/hide today hours functionality for Map.
  Drupal.behaviors.leafletPopupObserver = {
    attach: function (context, settings) {
      once('leaflet-observer', 'body', context).forEach(function () {
        observeLeafletPopups(settings);
      });
    }
  };

  Drupal.behaviors.today_hours = {

    /**
     * Used to track the setInveral.
     */
    refreshTimer: false,

    /**
     * @returns {string}
     */
    getDayOfWeek: function (tz) {
      // ISO day of week. returns a number of day of week from 1 to 7.
      return moment().tz(tz).format('E');
    },

    /**
     * @returns {string}
     */
    getDate: function (tz) {
      return moment().tz(tz).format('YYYY-MM-DD');
    },

    /**
     * Primary method for updating the today hours.
     */
    updateTodayHours: function () {
      if (typeof drupalSettings.openy_hours_formatter === 'undefined') {
        drupalSettings.openy_hours_formatter = {};
      }

      const todayHours = document.querySelectorAll('.today-hours > .today');
      let hoursData = [];
      const branchHours = drupalSettings.openy_hours_formatter.branch_hours || [];
      let tz = drupalSettings.openy_hours_formatter.tz || 'America/New York';
      tz = tz.replace(/ /g, '_');
      const keys = drupalSettings.openy_hours_formatter.keys || ['branch_hours', 'center_hours', 'open_hours', 'before_school_enrichment'];
      // Prioritize these arbitrary hours names first.
      keys.reverse().forEach(function (name) {
        if (typeof branchHours[name] !== 'undefined') {
          hoursData = branchHours[name];
        }
      });
      // Fallback to the first set of hours then.
      if (!hoursData.length && branchHours.length) {
        hoursData = branchHours.slice(0, 1);
      }

      if (hoursData.length) {
        const todayString = Drupal.behaviors.today_hours.getDate(tz);
        let dayOfWeek = Drupal.behaviors.today_hours.getDayOfWeek(tz);
        // got a value from 1..7, but in array keys 0..6
        dayOfWeek--;
        const hours = hoursData;
        const exceptions = []; // Holidays and other day exceptions will come later.

        if (typeof exceptions[todayString] !== 'undefined') {
          setText(todayHours, exceptions[todayString]);
        }
        else {
          setText(todayHours, hours[dayOfWeek]);
        }
      }
    },

    /**
     * Drupal behavior attach.
     *
     * @param context
     * @param settings
     */
    attach: function (context, settings) {

      const todayHours = Array.from(document.querySelectorAll('.today-hours > .today'));
      const onceClass = 'refresh-interval-set';

      // Bail out if there's already refresh action set.
      if (!todayHours.some(function (element) { return element.classList.contains(onceClass); })) {

        // This will ensure that if people leave the tab open or the page comes back
        // into memory on a phone the hour will always be correct.
        this.refreshTimer = setInterval(this.updateTodayHours, 60 * 1000);

        // Run for the first time.
        this.updateTodayHours();
        todayHours.forEach(function (element) {
          element.classList.add(onceClass);
        });
      }
    }

  };
})(once);
