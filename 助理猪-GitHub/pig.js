(() => {
  const bubble = document.querySelector('.mascot .bubble');
  if (!bubble) return;
  const greet = () => {
    bubble.classList.add('visible');
    setTimeout(() => bubble.classList.remove('visible'), 2400);
  };
  greet();
  setInterval(greet, 9000);
})();
