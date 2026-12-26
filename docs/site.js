// La demo cambia de hoja al tocar un pedido; los botones de copiar, copian.
const sheet = document.querySelector('#sheet');
const unders = document.querySelectorAll('.under');
const asks = [...document.querySelectorAll('.ask button')];
asks.forEach((button, i) => {
  button.onclick = () => {
    asks.forEach((b) => b.setAttribute('aria-pressed', b === button));
    sheet.querySelector('.note').textContent = button.dataset.note;
    sheet.querySelector('.text').textContent = button.dataset.text;
    sheet.querySelector('.go').href = 'https://x.com/intent/tweet?text=' + encodeURIComponent(button.dataset.text);
    sheet.className = 'sheet p' + i;
    unders.forEach((u, k) => { u.className = 'under p' + ((i + k + 1) % 3); });
    void sheet.offsetWidth;
    sheet.classList.add('arrive');
  };
});
for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.textContent;
  button.onclick = async () => {
    const source = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent.trim());
      button.textContent = button.dataset.done;
      setTimeout(() => { button.textContent = label; }, 2500);
    } catch {
      getSelection().selectAllChildren(source); // sin permiso: queda seleccionado
    }
  };
}
