window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    window.location.reload();
  }
});

document.addEventListener("DOMContentLoaded", function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Hero background slideshow (activates when images are added) */
  const slideshow = document.getElementById("heroSlideshow");
  if (slideshow) {
    const slides = Array.from(slideshow.querySelectorAll("img"));

    if (slides.length) {
      slideshow.classList.add("has-media");

      if (!slides[0].classList.contains("is-active")) {
        slides[0].classList.add("is-active");
      }

      // Decode every frame up front. The hero photos are large, and decoding
      // one at swap time left a blank frame before the next image painted.
      slides.forEach(function (img) {
        if (typeof img.decode === "function") {
          img.decode().catch(function () {});
        }
      });

      if (slides.length > 1 && !reduceMotion) {
        const FADE_MS = 1400;
        let current = 0;
        let switching = false;

        function showSlide(index) {
          const next = slides[index];
          const previous = slides[current];

          function reveal() {
            // Fade the next frame in on top of the current one, so the
            // background never shows through the middle of the crossfade.
            next.style.zIndex = "1";
            previous.style.zIndex = "0";
            next.classList.add("is-active");
            current = index;

            window.setTimeout(function () {
              previous.classList.remove("is-active");
              previous.style.zIndex = "";
              next.style.zIndex = "";
              switching = false;
            }, FADE_MS);
          }

          if (typeof next.decode === "function") {
            next.decode().then(reveal, reveal);
          } else if (next.complete) {
            reveal();
          } else {
            next.addEventListener("load", reveal, { once: true });
            next.addEventListener("error", reveal, { once: true });
          }
        }

        window.setInterval(function () {
          if (document.hidden || switching) return;
          switching = true;
          showSlide((current + 1) % slides.length);
        }, 6500);
      }
    }
  }

  /* Scroll reveal for sections */
  const revealElements = Array.from(document.querySelectorAll(".reveal"));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach(function (element) {
      element.classList.add("is-visible");
    });
  } else {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0, rootMargin: "0px 0px -20px 0px" }
    );

    revealElements.forEach(function (element) {
      revealObserver.observe(element);
    });
  }

  /* Counters start when the stats row is in view */
  const counters = Array.from(document.querySelectorAll(".counter"));

  function animateCounter(element) {
    const target = Number(element.dataset.target || 0);
    const suffix = element.dataset.suffix || "";
    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(target * eased);

      element.textContent = value.toLocaleString("en-US") + suffix;

      if (progress < 1) {
        window.requestAnimationFrame(tick);
      }
    }

    window.requestAnimationFrame(tick);
  }

  function setCounterFinal(element) {
    const target = Number(element.dataset.target || 0);
    element.textContent = target.toLocaleString("en-US") + (element.dataset.suffix || "");
  }

  if (reduceMotion || !("IntersectionObserver" in window)) {
    counters.forEach(setCounterFinal);
  } else {
    const counterObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach(function (counter) {
      counterObserver.observe(counter);
    });
  }
});
