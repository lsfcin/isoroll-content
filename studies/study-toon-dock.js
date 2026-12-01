// Study #2 dock rows generated from DOCK_ROWS (study-toon-params.js): button rows and sliders, their refresh and the shared-uniform sync.
import { DOCK_ROWS } from './study-toon-params.js';
import { clamp } from './study-toon-motion.js';

const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, ...(text === undefined ? {} : { textContent: text }) });
const $ = s => document.querySelector(s);

function buttonRow(row) {
  const div = make('div', 'btn-row');
  for (const [value, label] of row.options) {
    const b = make('button', 'mini', label);
    b.dataset.dock = row.key;
    b.dataset.value = value;
    div.append(b);
  }
  return div;
}

function sliderRow(row) {
  const label = make('label', 'slider-row');
  const input = Object.assign(document.createElement('input'), { type: 'range', min: String(Math.round(row.min * 100)), max: String(Math.round(row.max * 100)), step: row.max - row.min <= 0.5 ? '1' : '5' });
  input.id = `${row.key}Slider`;
  label.id = `${row.key}Row`;
  label.append(make('span', '', row.label), input, Object.assign(make('em', ''), { id: `${row.key}Lbl` }));
  return label;
}

// A button of a `reload` row has no live apply: it reloads the page with the new value in the URL.
function reloadWith(key, value) {
  const url = new URL(location.href);
  url.searchParams.set(key, value);
  location.assign(url);
}

// Fills each `[data-rows=group]` container with its rows. `onChange` runs after every edit (the UI refresh, which calls sync).
export function createDockRows({ state, shared, markShadowDirty, onChange }) {
  for (const row of DOCK_ROWS) $(`[data-rows="${row.group}"]`).append(row.options ? buttonRow(row) : sliderRow(row));
  const buttons = key => [...document.querySelectorAll(`[data-dock="${key}"]`)];
  const edited = row => { if (row.dirty) markShadowDirty(); onChange(); };

  for (const row of DOCK_ROWS) {
    if (row.options) {
      buttons(row.key).forEach(b => {
        b.onclick = () => {
          if (row.reload) return reloadWith(row.key, b.dataset.value);
          state[row.key] = b.dataset.value;
          edited(row);
        };
      });
    } else {
      $(`#${row.key}Slider`).oninput = e => {
        state[row.key] = clamp(Number(e.target.value) / 100, row.min, row.max);
        edited(row);
      };
    }
  }

  // Active buttons, slider positions, labels and visibility follow the state; uniform-backed rows are pushed to the shaders.
  function sync() {
    for (const row of DOCK_ROWS) {
      if (row.options) {
        buttons(row.key).forEach(b => b.classList.toggle('active-toggle', b.dataset.value === state[row.key]));
      } else {
        $(`#${row.key}Row`).style.display = row.when(state) ? '' : 'none';
        $(`#${row.key}Slider`).value = String(Math.round(state[row.key] * 100));
        $(`#${row.key}Lbl`).textContent = state[row.key].toFixed(2) + row.unit;
      }
      if (row.uniform) shared[row.uniform].value = row.options ? row.options.findIndex(o => o[0] === state[row.key]) : state[row.key];
    }
  }
  return { sync };
}
