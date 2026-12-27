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
  var question = $("question"), answers = $("answers"), won = $("won"), go = $("go");
  var bar = $("mood"), status = $("status");
  var buttons = Array.prototype.slice.call(answers.querySelectorAll("button"));

  var GOAL = 3;             // three right answers bring all the colours back
  var hearts = 0, queue = [], busy = false;

  function newQuestion() {
    var a = pick(2, 9), b = pick(4, 9), v = a + b;
    return { text: a + " + " + b + " = ?", value: v, near: [v - 1, v + 1, v + 2, v - 2, v + 10, Math.abs(a - b)] };
  }

  function choices(q) {
    var list = [q.value];
    shuffle(q.near.slice(0, 4)).concat(q.near.slice(4), [q.value + 4, q.value + 5]).forEach(function (n) {
      if (list.length < 4 && n >= 0 && list.indexOf(n) < 0) list.push(n);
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

  function ask(spoken) {
    var q = queue[0], list = q.choices || choices(q);
    question.textContent = q.text;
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

  function finish(byKeyboard) {
    cat.src = text.catHappy;
    say(text.won);
    status.textContent = text.won + " " + text.joined;
    question.hidden = answers.hidden = true;
    won.hidden = false;
    if (byKeyboard) go.focus({ preventScroll: true });
  }

  function answer(button) {
    if (busy) return;
    busy = true;
    var q = queue.shift(), right = Number(button.textContent) === q.value;
    var byKeyboard = button.matches(":focus-visible");
    buttons.forEach(function (b) { b.setAttribute("aria-disabled", "true"); });
    button.className = right ? "right" : "wrong";

    if (right) {
      hearts++;
      sendHearts();
      mood();
      if (hearts === GOAL) {
        setTimeout(function () { finish(byKeyboard); }, calm.matches ? 300 : 800);
        return;
      }
      var line = hearts / GOAL >= 0.5 ? text.happy : text.more;
      say(line);
      setTimeout(function () { ask(text.right + " " + line); }, 1000);
    } else {
      // as in the app: no penalty, and the question comes back later
      queue.push(q);
      say(text.wrong);
      if (!calm.matches && button.animate) {
        button.animate(
          [0, -7, 7, -5, 5, 0].map(function (x) { return { transform: "translateX(" + x + "px)" }; }),
          { duration: 360 }
        );
      }
      setTimeout(function () { ask(text.wrong); }, 1400);
    }
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () { answer(button); });
  });

  // The first question is already in the page; the script only adds the next two.
  queue.push({
    text: question.textContent, value: 13, near: [12, 15, 3, 14],
    choices: buttons.map(function (b) { return b.textContent; })
  });
  while (queue.length < GOAL) {
    var next = newQuestion();
    if (!queue.some(function (q) { return q.text === next.text; })) queue.push(next);
  }
  ask();
  (window.requestIdleCallback || setTimeout)(function () { new Image().src = text.catHappy; });

  // ---------- the cat walks the map as the page scrolls ----------

  var view = $("view"), world = $("world"), road = $("road"), walker = $("walker");
  var stops = Array.prototype.slice.call(document.querySelectorAll(".stop"));
  var waiting = false;

  function walk() {
    waiting = false;
    var box = view.getBoundingClientRect(), tall = window.innerHeight;
    if (box.bottom < -80 || box.top > tall + 80) return;
    // from the moment the picture's middle comes up the screen until it is about to leave at the top
    var part = (tall * 0.95 - (box.top + box.height / 2)) / (tall * 0.75);
    part = Math.max(0.06, Math.min(0.94, part));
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

  if (!calm.matches && road.getPointAtLength) {
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    soon();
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
  }

  // ---------- a tap makes a picture hop ----------

  document.querySelectorAll(".hop, .secret").forEach(function (picture) {
    picture.addEventListener("click", function () {
      if (calm.matches || !picture.animate) return;
      picture.animate(
        [{ translate: "0 0" }, { translate: "0 -22px", offset: 0.4 }, { translate: "0 0", offset: 0.75 }, { translate: "0 -7px", offset: 0.87 }, { translate: "0 0" }],
        { duration: 520, easing: "ease-out" }
      );
    });
  });
})();
