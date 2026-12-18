/*
 * INTHEMOAT Apps shared motion
 *
 * One restrained motion language for every page:
 * - a short, staggered entrance
 * - springy feedback only where the user acts
 * - no hidden-by-default content, so the page still works if Anime.js
 *   or this file cannot load
 */
(function () {
  "use strict";

  if (!window.anime) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var anime = window.anime;

  function all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function one(selector, root) {
    return (root || document).querySelector(selector);
  }

  function withoutTransition(elements, run) {
    elements.forEach(function (el) {
      el.dataset.motionTransition = el.style.transition || "";
      el.style.transition = "none";
    });
    run(function () {
      elements.forEach(function (el) {
        el.style.transition = el.dataset.motionTransition || "";
        delete el.dataset.motionTransition;
        el.style.removeProperty("transform");
        el.style.removeProperty("opacity");
      });
    });
  }

  function enter(selector, options) {
    var elements = all(selector);
    if (!elements.length) return;
    options = options || {};

    withoutTransition(elements, function (done) {
      anime({
        targets: elements,
        opacity: [0, 1],
        translateY: [options.y == null ? 18 : options.y, 0],
        scale: [options.scale == null ? 0.985 : options.scale, 1],
        delay: anime.stagger(options.stagger == null ? 55 : options.stagger, {
          start: options.delay || 0
        }),
        duration: options.duration || 620,
        easing: "easeOutElastic(1, .72)",
        complete: done
      });
    });
  }

  function pop(element, scale, duration) {
    if (!element) return;
    anime.remove(element);
    var oldTransition = element.style.transition;
    element.style.transition = "none";
    anime({
      targets: element,
      scale: [1, scale || 1.08, 1],
      duration: duration || 420,
      easing: "easeOutElastic(1, .55)",
      complete: function () {
        element.style.transition = oldTransition;
        element.style.removeProperty("transform");
        element.style.removeProperty("opacity");
      }
    });
  }

  function pressable(selector, pressedScale) {
    all(selector).forEach(function (el) {
      if (el.dataset.motionPressable) return;
      el.dataset.motionPressable = "1";

      function press() {
        if (el.disabled) return;
        anime.remove(el);
        el.style.transition = "none";
        anime({
          targets: el,
          scale: pressedScale || 0.965,
          duration: 110,
          easing: "easeOutQuad"
        });
      }

      function release() {
        if (el.disabled) return;
        anime.remove(el);
        anime({
          targets: el,
          scale: 1,
          duration: 460,
          easing: "easeOutElastic(1, .48)",
          complete: function () {
            el.style.removeProperty("transform");
            el.style.removeProperty("opacity");
            el.style.removeProperty("transition");
          }
        });
      }

      el.addEventListener("pointerdown", press);
      el.addEventListener("pointerup", release);
      el.addEventListener("pointercancel", release);
      el.addEventListener("pointerleave", release);
    });
  }

  function iconPlay(selector) {
    all(selector).forEach(function (icon) {
      var host = icon.closest("a, button, .card") || icon;
      function play() {
        anime.remove(icon);
        anime({
          targets: icon,
          rotate: [0, -5, 4, 0],
          scale: [1, 1.12, 1],
          duration: 480,
          easing: "easeOutElastic(1, .5)",
          complete: function () {
            icon.style.removeProperty("transform");
          }
        });
      }
      host.addEventListener("pointerenter", play);
      host.addEventListener("focus", play);
    });
  }

  function observeAdded(selector, callback) {
    var root = one(selector);
    if (!root || !window.MutationObserver) return;
    new MutationObserver(function (records) {
      records.forEach(function (record) {
        Array.prototype.forEach.call(record.addedNodes, function (node) {
          if (node.nodeType === 1) callback(node);
        });
      });
    }).observe(root, { childList: true, subtree: true });
  }

  function observeClass(element, callback) {
    if (!element || !window.MutationObserver) return;
    var previous = element.className;
    new MutationObserver(function () {
      if (element.className === previous) return;
      previous = element.className;
      callback(element);
    }).observe(element, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------- top page ---------- */
  if (one(".wrap header") && one(".grid .card")) {
    enter("header > *", { y: 14, scale: 0.99, stagger: 70 });
    enter("h2", { y: 12, scale: 0.99, stagger: 90, delay: 130 });
    enter(".card", { y: 24, scale: 0.97, stagger: 58, delay: 190 });
    enter("footer", { y: 8, scale: 1, delay: 620, duration: 460 });
    iconPlay(".card .icon");
    pressable("a.card .icon", 0.9);
  }

  /* ---------- dashboard ---------- */
  if (one(".app .panels")) {
    enter("header > *", { y: 10, scale: 0.99, stagger: 65 });
    enter("main.panels .panel", { y: 22, scale: 0.982, stagger: 90, delay: 110 });
    enter(".bottom > *", { y: 20, scale: 0.982, stagger: 90, delay: 230 });

    pressable(
      ".icon-btn, .chip, .set-btn, .lap-btn, .step-btn, .reset-btn",
      0.94
    );
    pressable(".start-btn", 0.975);
    iconPlay(".icon-btn svg, .panel-tag svg");

    all(".presets .chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        pop(one("#timerTime"), 1.035, 460);
      });
    });

    var wpmTimer = null;
    function pulseWpm() {
      window.clearTimeout(wpmTimer);
      wpmTimer = window.setTimeout(function () {
        pop(one("#wpmValue"), 1.07, 460);
        pop(one("#wpsValue"), 1.05, 420);
      }, 40);
    }
    all(".word-presets .chip, #wordsMinus, #wordsPlus").forEach(function (el) {
      el.addEventListener("click", pulseWpm);
    });
    var wordsInput = one("#wordsInput");
    if (wordsInput) wordsInput.addEventListener("change", pulseWpm);

    observeAdded("#laps", function (node) {
      if (!node.classList || !node.classList.contains("lap-chip")) return;
      anime({
        targets: node,
        opacity: [0, 1],
        translateY: [10, 0],
        scale: [0.82, 1],
        duration: 520,
        easing: "easeOutElastic(1, .55)",
        complete: function () {
          node.style.removeProperty("transform");
          node.style.removeProperty("opacity");
        }
      });
    });

    observeClass(one("#statusPill"), function (pill) {
      pop(pill, 1.09, 440);
    });

    observeClass(one("#timerPanel"), function (panel) {
      if (!panel.classList.contains("timeup")) return;
      var time = one("#timerTime");
      if (!time) return;
      anime.remove(time);
      anime({
        targets: time,
        scale: [1, 1.055, 0.99, 1.035, 1],
        duration: 760,
        easing: "easeOutElastic(1, .5)",
        complete: function () {
          time.style.removeProperty("transform");
        }
      });
    });

    observeClass(one("#toast"), function (toast) {
      if (!toast.classList.contains("show")) return;
      anime.remove(toast);
      toast.style.transition = "none";
      anime({
        targets: toast,
        translateX: "-50%",
        translateY: 0,
        scale: [0.96, 1.035, 1],
        duration: 460,
        easing: "easeOutElastic(1, .55)",
        complete: function () {
          toast.style.removeProperty("transform");
          toast.style.removeProperty("transition");
        }
      });
    });
  }

  /* ---------- The Sushi ---------- */
  if (one("#beltWrap") && one("#answerBox")) {
    enter(".top > *", { y: 14, scale: 0.99 });
    enter(".hud .stat", { y: 18, scale: 0.96, stagger: 65, delay: 90 });
    enter("#beltWrap", { y: 22, scale: 0.985, delay: 210 });
    enter("#answerBox", { y: 20, scale: 0.985, delay: 300 });
    enter(".controls > *", { y: 14, scale: 0.96, stagger: 48, delay: 390 });
    enter("#rankingBox", { y: 18, scale: 0.985, delay: 520 });

    pressable(".controls button, .controls select", 0.94);

    observeAdded("#beltWrap", function (node) {
      if (!node.classList || !node.classList.contains("plate")) return;
      node.style.transformOrigin = "50% 85%";
      anime({
        targets: node,
        opacity: [0, 1],
        scale: [0.72, 1],
        duration: 460,
        easing: "easeOutElastic(1, .58)",
        complete: function () {
          if (!node.classList.contains("done")) {
            node.style.removeProperty("transform");
            node.style.removeProperty("opacity");
          }
        }
      });
    });

    var lastResultMotion = 0;
    observeAdded("#result", function () {
      var result = one("#result");
      if (!result || result.style.display === "none") return;
      if (Date.now() - lastResultMotion < 180) return;
      lastResultMotion = Date.now();
      anime({
        targets: result,
        opacity: [0, 1],
        translateY: [18, 0],
        scale: [0.97, 1],
        duration: 620,
        easing: "easeOutElastic(1, .62)",
        complete: function () {
          result.style.removeProperty("transform");
          result.style.removeProperty("opacity");
        }
      });
      pop(one("#result .big"), 1.12, 650);
      pressable("#result button", 0.94);
    });

    var rankingList = one("#rankingList");
    if (rankingList && window.MutationObserver) {
      var rankingSeen = false;
      new MutationObserver(function () {
        if (rankingSeen) return;
        rankingSeen = true;
        pop(one("#rankingBox"), 1.012, 520);
      }).observe(rankingList, { childList: true, characterData: true, subtree: true });
    }

    var score = one("#score");
    if (score && window.MutationObserver) {
      new MutationObserver(function () {
        if (score.textContent !== "0") pop(score, 1.12, 380);
      }).observe(score, { childList: true, characterData: true, subtree: true });
    }
  }
})();
