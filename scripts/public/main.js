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
      slides[0].classList.add("is-active");

      if (slides.length > 1 && !reduceMotion) {
        let current = 0;
        window.setInterval(function () {
          slides[current].classList.remove("is-active");
          current = (current + 1) % slides.length;
          slides[current].classList.add("is-active");
        }, 6000);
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
