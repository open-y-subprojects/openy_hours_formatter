(function (once) {

  "use strict";

  /**
   * Hides the clicked link, shows the opposite link next to it and toggles
   * the branch hours that sit beside the opposite link.
   */
  function switchLinks(link, oppositeSelector, hideHours) {
    link.classList.add('hidden');
    link.parentElement.querySelectorAll(oppositeSelector).forEach(function (opposite) {
      opposite.classList.remove('hidden');
      opposite.parentElement.querySelectorAll('.branch-hours').forEach(function (hours) {
        hours.classList.toggle('hidden', hideHours);
      });
    });
  }

  /**
   * Sets the text of every element; undefined leaves the text as it is.
   */
  function setText(elements, text) {
    if (typeof text === 'undefined') {
      return;
    }
    elements.forEach(function (element) {
      element.textContent = text;
    });
  }

  Drupal.behaviors.openy_hours_formatter = {
    attach: function (context, settings) {
      once('today-hours-show-link', '.today-hours .show-link').forEach(function (link) {
        link.addEventListener('click', function (e) {
          e.preventDefault();
          switchLinks(link, '.hide-link', false);
        });
      });
      once('today-hours-hide-link', '.today-hours .hide-link').forEach(function (link) {
        link.addEventListener('click', function (e) {
          e.preventDefault();
          switchLinks(link, '.show-link', true);
        });
      });
    }
  };

  // Applied show/hide today hours functionality for Map.
  Drupal.behaviors.leafletPopupObserver = {
    attach: function (context, settings) {
      once('leaflet-observer', 'body', context).forEach(function () {
        const observer = new MutationObserver(function (mutations) {
          mutations.forEach(function (mutation) {
            mutation.addedNodes.forEach(function (node) {
              if (node.nodeType === Node.ELEMENT_NODE && node.classList && node.classList.contains('leaflet-popup')) {
                Drupal.attachBehaviors(node, settings);
              }
            });
          });
        });
        
        observer.observe(document.body, {
          childList: true,
          subtree: true
        });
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

      var todayHours = document.querySelectorAll('.today-hours > .today');
      var hoursData = [];
      var branchHours = drupalSettings.openy_hours_formatter.branch_hours || [];
      var tz = drupalSettings.openy_hours_formatter.tz || 'America/New York';
      tz = tz.replace(/ /g,"_");
      var keys = drupalSettings.openy_hours_formatter.keys || ['branch_hours', 'center_hours', 'open_hours', 'before_school_enrichment'];
      // Prioritize these arbitrary hours names first.
      keys.reverse().forEach(function (name) {
        if (typeof branchHours[name] != 'undefined') {
          hoursData = branchHours[name];
        }
      });
      // Fallback to the first set of hours then.
      if (!hoursData.length && branchHours.length) {
        hoursData = branchHours.slice(0, 1);
      }

      if (hoursData.length) {
        var todayString = Drupal.behaviors.today_hours.getDate(tz);
        var dayOfWeek = Drupal.behaviors.today_hours.getDayOfWeek(tz);
        // got a value from 1..7, but in array keys 0..6
        dayOfWeek--;
        var hours = hoursData;
        var exceptions = []; // Holidays and other day exceptions will come later.

        if (typeof exceptions[todayString] != 'undefined') {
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

      var todayHours = document.querySelectorAll('.today-hours > .today');
      var onceClass = 'refresh-interval-set';

      // Bail out if there's already refresh action set.
      if (!Array.from(todayHours).some(function (element) { return element.classList.contains(onceClass); })) {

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
