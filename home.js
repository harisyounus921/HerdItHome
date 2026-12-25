(() => {
  'use strict';
  const demo = document.querySelector('#farm-demo');
  const animal = document.querySelector('#demo-animal');
  const animalImage = document.querySelector('#demo-animal-image');
  const pens = [...document.querySelectorAll('.pen')];
  const title = document.querySelector('#demo-title');
  const hint = document.querySelector('#demo-hint');
  const feedback = document.querySelector('#demo-feedback');
  const score = document.querySelector('#demo-score');
  const complete = document.querySelector('#demo-complete');
  const steps = [
    {name: 'cow', lane: 2},
    {name: 'goat', lane: 1},
    {name: 'chicken', lane: 0},
    {name: 'lion', lane: null, image: 'assets/lion.png'}
  ];
  let step = 0;
  let lane = 1;
  let busy = false;
  let pointerStart = null;
  let ignoreClick = false;
  let returnToAnimal = false;
  let motionTimer;
  let pointerTimer;

  // Keep the lion visible if either uploaded image format is unavailable.
  animalImage.addEventListener('error', () => {
    if (steps[step]?.name === 'lion' && animalImage.getAttribute('src') === 'assets/lion.png') {
      animalImage.src = 'assets/lion.webp';
    }
  });

  function setLane(value) {
    lane = Math.max(0, Math.min(2, value));
    animal.style.setProperty('--lane', lane);
    const current = steps[step];
    const laneNames = ['left', 'middle', 'right'];
    animal.setAttribute('aria-label', current.lane === null ? 'Tap to scare away the lion' : `${current.name} in ${laneNames[lane]} lane. Use left and right arrow keys to move, then Enter to send home.`);
    pens.forEach((pen, index) => pen.classList.toggle('is-target', current.lane !== null && index === lane));
  }

  function render() {
    const current = steps[step];
    animalImage.src = current.image || `assets/${current.name}.webp`;
    animalImage.alt = current.name[0].toUpperCase() + current.name.slice(1);
    animal.classList.remove('is-going', 'is-shaking');
    animal.disabled = false;
    pens.forEach(pen => { pen.disabled = current.lane === null; });
    setLane(1);
    title.textContent = current.lane === null ? 'Uh-oh! A cheeky visitor.' : `Can you get the ${current.name} home?`;
    hint.textContent = current.lane === null ? 'This visitor doesn’t belong in a pen. Tap the lion to send him on his way!' : 'Swipe to the matching lane, then tap the animal. Or tap its pen.';
    score.textContent = `${Math.min(step, 3)} / 3 home`;
    if (current.lane === null) feedback.textContent = 'Watch out! Tap the lion to keep your little herd safe.';
    busy = false;
  }

  function sendHome(targetLane) {
    if (busy || !complete.hidden) return;
    const current = steps[step];
    if (current.lane !== null && targetLane !== current.lane) {
      setLane(targetLane);
      feedback.textContent = `Almost! Look for the ${current.name} on the matching pen.`;
      animal.classList.remove('is-shaking');
      void animal.offsetWidth;
      animal.classList.add('is-shaking');
      return;
    }
    if (current.lane !== null) setLane(targetLane);
    returnToAnimal = document.activeElement === animal;
    busy = true;
    animal.disabled = true;
    pens.forEach(pen => { pen.disabled = true; });
    animal.classList.add('is-going');
    feedback.textContent = current.lane === null ? 'Off you go, cheeky lion! Everyone is safe and sound.' : `Home sweet home! The ${current.name} is in the right pen.`;
    score.textContent = `${Math.min(step + 1, 3)} / 3 home`;
    motionTimer = window.setTimeout(() => {
      step += 1;
      if (step === steps.length) {
        complete.hidden = false;
        animal.hidden = true;
        pens.forEach(pen => pen.classList.remove('is-target'));
        // Keep keyboard focus inside the now-completed preview.
        document.querySelector('#demo-replay').focus({preventScroll: true});
      } else {
        render();
        if (returnToAnimal) animal.focus({preventScroll: true});
      }
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : 650);
  }

  pens.forEach((pen, index) => pen.addEventListener('click', () => sendHome(index)));
  animal.addEventListener('click', () => {
    if (ignoreClick) return;
    sendHome(lane);
  });
  animal.addEventListener('keydown', event => {
    if (busy) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (steps[step].lane !== null) setLane(lane + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  animal.addEventListener('pointerdown', event => {
    if (busy || steps[step].lane === null || !event.isPrimary || event.button !== 0) return;
    pointerStart = {x: event.clientX, y: event.clientY};
    animal.setPointerCapture(event.pointerId);
  });
  animal.addEventListener('pointerup', event => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = null;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    ignoreClick = true;
    window.clearTimeout(pointerTimer);
    pointerTimer = window.setTimeout(() => { ignoreClick = false; }, 0);
    if (Math.abs(dx) > Math.abs(dy)) {
      setLane(lane + (dx > 0 ? 1 : -1));
      feedback.textContent = 'Now tap your animal to send it home.';
    } else if (dy < -24) {
      sendHome(lane);
    }
  });
  animal.addEventListener('pointercancel', () => { pointerStart = null; });
  document.querySelector('#demo-replay').addEventListener('click', () => {
    window.clearTimeout(motionTimer);
    step = 0;
    complete.hidden = true;
    animal.hidden = false;
    feedback.textContent = 'Three little friends are waiting for you.';
    render();
    animal.focus({preventScroll: true});
  });
  render();

  const dialog = document.querySelector('#screenshot-dialog');
  document.querySelectorAll('[data-image]').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelector('#dialog-title').textContent = card.dataset.title;
      const image = document.querySelector('#dialog-image');
      image.src = `assets/${card.dataset.image}.webp`;
      image.alt = card.querySelector('img').alt;
      document.querySelector('#dialog-description').textContent = card.dataset.description;
      dialog.showModal();
    });
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
})();
