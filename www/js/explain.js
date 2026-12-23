import {h, btn} from './ui.js';
import {speak} from './voice.js';
import {explainText} from './coach.js';
export function explainView(sections) {
  return h('div', {class: 'explain'}, btn('🔊 Read it to me', () => speak(explainText(sections), true)),
    sections.map(s => h('section', {}, h('h4', {}, s.title), s.text ? h('p', {}, s.text) : null,
      s.steps?.length ? h('ol', {}, s.steps.map(x => h('li', {}, h('b', {}, `${x.who}: ${x.san}`), ` ${x.text}`))) : null,
      s.result ? h('p', {class: 'result'}, s.result) : null,
      s.list ? h('ul', {}, s.list.map(t => h('li', {}, t))) : null)));
}
/** A button that opens the explanation underneath. */
export function explainToggle(sections) {
  const box = h('div');
  const b = btn('📖 Full explanation', () => {
    if (box.firstChild) { box.textContent = ''; b.textContent = '📖 Full explanation'; }
    else { box.append(explainView(sections)); b.textContent = 'Hide explanation'; }
  });
  return h('div', {}, b, box);
}
