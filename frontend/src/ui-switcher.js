/**
 * Shared old/new UI switcher.
 *
 * Both entry points call mountUiSwitcher() the same way. To change where the
 * button leads, edit the TARGET/PATH/LABEL tables below — nothing else knows
 * about the two apps.
 */
import './ui-switcher.css';

const TARGET = { v2: 'legacy', legacy: 'v2' };
const PATH = { v2: '/', legacy: '/index-legacy.html' };
const LABEL = { v2: 'Old UI', legacy: 'New UI' };

/**
 * @param {'v2' | 'legacy'} current which UI is calling this
 */
export function mountUiSwitcher(current) {
  const next = TARGET[current];
  if (!next) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ui-switch';
  button.dataset.to = next;
  button.setAttribute('aria-label', `Switch to ${LABEL[current]}`);
  button.title = `Switch to ${LABEL[current]}`;
  button.innerHTML = `<span class="ui-switch__glyph" aria-hidden="true">⇄</span><span class="ui-switch__label">${LABEL[current]}</span>`;

  button.addEventListener('click', () => {
    window.location.assign(PATH[next]);
  });

  document.body.appendChild(button);
}
