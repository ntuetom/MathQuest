// The main page: the small battle at the top, the cat that walks the map, and pictures that hop when tapped.
// Nothing here is stored or sent anywhere.
(function () {
  "use strict";

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var $ = function (id) { return document.getElementById(id); };
  var pick = function (from, to) { return from + Math.floor(Math.random() * (to - from + 1)); };

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = pick(0, i), kept = list[i];
      list[i] = list[j];
      list[j] = kept;
    }
    return list;
  }

  // ---------- battle ----------

  var hero = $("hero");
  if (!hero) return;

  var text = JSON.parse($("battle-text").textContent);
  var buddy = $("buddy"), cat = $("cat"), bubble = $("bubble"), fly = $("fly");
  var question = $("question"), answers = $("answers"), won = $("won");
  var bar = $("mood"), status = $("status");
  var buttons = Array.prototype.slice.call(answers.querySelectorAll("button"));

  var GOAL = 3;             // three right answers bring all the colours back
  var hearts = 0, queue = [], asked = null, busy = false;

  function sum(a, b) { return { a: a, b: b, value: a + b, text: a + " + " + b + " = " }; }

  // A new sum with an answer of its own: 5 + 8 right after "8 + 5 = 13" would only be copied
  function newQuestion() {
    var q = sum(pick(2, 9), pick(4, 9));
    return queue.concat(asked || []).some(function (other) { return other.value === q.value; }) ? newQuestion() : q;
  }

  // As in the app, the wrong ones are what children typically get. The first has the same last digit where it can
  // (a forgotten carry), or working out the ones would be enough.
  function choices(q) {
    var v = q.value, list = [v];
    [v - 10].concat(shuffle([v - 1, v + 1, Math.abs(q.a - q.b)]), [v + 2, v - 2]).forEach(function (n) {
      if (list.length < 4 && n > 0 && list.indexOf(n) < 0) list.push(n);
    });
    return shuffle(list);
  }

  function mood() {
    var part = hearts / GOAL;
    hero.style.setProperty("--mood", part);
    bar.setAttribute("aria-valuenow", Math.round(part * 100));
    hero.classList.toggle("sunny", part >= 0.5);
    hero.classList.toggle("happy", hearts === GOAL);
  }

  function say(line) { bubble.textContent = line; }

  // What Berry says while a question waits: it goes with the mood
  function line() { return hearts === 0 ? text.start : hearts / GOAL >= 0.5 ? text.happy : text.more; }

  function ask(spoken) {
    var q = asked = queue[0], list = q.choices || choices(q);
    say(line());
    question.textContent = q.text + "?";
    buttons.forEach(function (button, i) {
      button.textContent = list[i];
      button.className = "";
      button.removeAttribute("aria-disabled");
    });
    q.choices = null;
    busy = false;
    if (spoken) status.textContent = spoken + " " + q.text;
  }

  function sendHearts() {
    if (calm.matches || !fly.animate) return;
    var room = fly.getBoundingClientRect(), from = cat.getBoundingClientRect(), to = buddy.getBoundingClientRect();
    var x0 = from.left - room.left + from.width * 0.62, y0 = from.top - room.top + from.height * 0.45;
    var x1 = to.left - room.left + to.width * 0.42, y1 = to.top - room.top + to.height * 0.42;
    [0, 1, 2].forEach(function (i) {
      var heart = $("heart").cloneNode(true);
      heart.removeAttribute("id");
      fly.appendChild(heart);
      var lift = 60 + 34 * i;
      heart.animate(
        [
          { transform: "translate(" + x0 + "px," + y0 + "px) scale(.4)", opacity: 0 },
          { transform: "translate(" + (x0 + x1) / 2 + "px," + (Math.min(y0, y1) - lift) + "px) scale(1.1)", opacity: 1, offset: 0.55 },
          { transform: "translate(" + x1 + "px," + y1 + "px) scale(.7)", opacity: 0 }
        ],
        { duration: 620, delay: i * 110, easing: "ease-in-out", fill: "backwards" }
      ).onfinish = function () { heart.remove(); };
    });
    buddy.animate(
      [{ transform: "none" }, { transform: "scale(1.1)" }, { transform: "none" }],
      { duration: 420, delay: 520, easing: "ease-out" }
    );
  }

  function finish() {
    cat.src = text.catHappy;
    say(text.won);
    status.textContent = text.won;
    // the card keeps its size, so nothing below it moves
    won.style.minHeight = question.offsetHeight + answers.offsetHeight + "px";
    question.hidden = answers.hidden = true;
    won.hidden = false;
    // The button just used is gone, so a keyboard or a screen reader goes on from here
    won.focus({ preventScroll: true });
  }

  function answer(button) {
    if (busy) return;
    busy = true;
    var q = queue.shift(), right = Number(button.textContent) === q.value;
    question.textContent = q.text + q.value;
    button.className = "wrong";
    buttons.forEach(function (b) {
      b.setAttribute("aria-disabled", "true");
      if (Number(b.textContent) === q.value) b.className = "right";
    });

    if (right) {
      hearts++;
      sendHearts();
      mood();
      if (hearts === GOAL) {
        setTimeout(finish, calm.matches ? 300 : 800);
        return;
      }
      say(line());
      setTimeout(function () { ask(text.right + " " + line()); }, 1000);
    } else {
      // As in the app, the question comes back after two others. (There a wrong answer also costs a star.)
      while (queue.length < 2) queue.push(newQuestion());
      queue.splice(2, 0, q);
      say(text.wrong);
      if (!calm.matches && button.animate) {
        button.animate(
          [0, -7, 7, -5, 5, 0].map(function (x) { return { transform: "translateX(" + x + "px)" }; }),
          { duration: 360 }
        );
      }
      setTimeout(function () { ask(q.text + q.value + ". " + text.wrong); }, 1900);
    }
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () { answer(button); });
  });

  // The first question, 8 + 5, is already in the page with its answers; the script only adds the next two.
  queue.push(sum(8, 5));
  queue[0].choices = buttons.map(function (b) { return b.textContent; });
  while (queue.length < GOAL) queue.push(newQuestion());
  ask();
  (window.requestIdleCallback || setTimeout)(function () { new Image().src = text.catHappy; });

  // ---------- the cat walks the map as the page scrolls ----------

  var view = $("view"), world = $("world"), road = $("road"), walker = $("walker");
  var stops = Array.prototype.slice.call(document.querySelectorAll(".stop"));
  var waiting = false, leaving = 0;

  function walk(now) {
    waiting = false;
    var box = view.getBoundingClientRect(), tall = window.innerHeight;
    if (box.bottom < -80 || box.top > tall + 80) return;
    // from the moment the picture's middle comes up the screen until it is about to leave at the top
    var part = (tall * 0.95 - (box.top + box.height / 2)) / (tall * 0.75);
    part = Math.max(0.06, Math.min(0.94, part));
    if (leaving) {
      var gone = Math.max(0, Math.min(1, (now - leaving) / 2600));
      part = 0.06 + (part - 0.06) * gone * gone * (3 - 2 * gone);
      if (gone < 1) soon(); else leaving = 0;
    }
    var at = road.getPointAtLength(road.getTotalLength() * part);
    walker.setAttribute("transform", "translate(" + at.x.toFixed(1) + " " + at.y.toFixed(1) + ")");
    stops.forEach(function (stop) { stop.classList.toggle("lit", Number(stop.dataset.at) <= part); });
    // on a narrow screen the picture is wider than the window, so it follows the cat
    var wide = world.getBoundingClientRect().width;
    if (wide > view.clientWidth + 1) view.scrollLeft = at.x / 1600 * wide - view.clientWidth / 2;
  }

  function soon() {
    if (waiting) return;
    waiting = true;
    window.requestAnimationFrame(walk);
  }

  // A link to the map: the cat sets off from the first sign and catches up with the page
  function setOff() {
    leaving = window.performance.now() + 700;
    soon();
  }

  if (!calm.matches && road.getPointAtLength) {
    view.classList.add("led");
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    document.querySelectorAll('a[href="#map"]').forEach(function (link) { link.addEventListener("click", setOff); });
    if (window.location.hash === "#map") setOff(); else soon();
  }

  // ---------- hearts for parents fill up when they come into view ----------

  var gauges = $("gauges");
  if (!calm.matches && "IntersectionObserver" in window) {
    gauges.classList.add("empty");
    var seen = new IntersectionObserver(function (list) {
      if (!list.some(function (entry) { return entry.isIntersecting; })) return;
      gauges.classList.remove("empty");
      seen.disconnect();
    }, { threshold: 0.4 });
    seen.observe(gauges);

    // Pictures move for a moment whenever they come into view
    var moving = new IntersectionObserver(function (list) {
      list.forEach(function (entry) { entry.target.classList.toggle("seen", entry.isIntersecting); });
    });
    document.querySelectorAll(".float, .star, .tick").forEach(function (picture) { moving.observe(picture); });
  }

  // ---------- a tap makes a picture hop ----------

  document.querySelectorAll(".hop, .secret").forEach(function (picture) {
    picture.addEventListener("click", function () {
      if (calm.matches || !picture.animate) return;
      picture.animate(
        [[0, 0], [0.4, -22], [0.75, 0], [0.87, -7], [1, 0]].map(function (at) { return { offset: at[0], transform: "translateY(" + at[1] + "px)" }; }),
        { duration: 520, easing: "ease-out" }
      );
    });
  });
})();
