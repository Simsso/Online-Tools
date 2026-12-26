import { $, el, setNotice } from '../../assets/js/ui.js';
import { positionRows, mapLink, errorMessage } from './logic.js';

const btn = $('#btn-update');
const loading = $('#loading-info');
const error = $('#error-info');
const table = $('#table-output');
const mapWrap = $('#map-link-wrap');
const highAccuracy = $('#high-accuracy');

if (!('geolocation' in navigator)) {
  $('#not-supported').hidden = false;
} else {
  $('#supported').hidden = false;
  btn.addEventListener('click', () => {
    btn.disabled = true;
    loading.hidden = false;
    setNotice(error);
    table.replaceChildren();
    mapWrap.hidden = true;
    const done = () => { btn.disabled = false; loading.hidden = true; };
    navigator.geolocation.getCurrentPosition((position) => {
      done();
      table.replaceChildren(el('tbody', {}, positionRows(position).map(([label, prop, value]) => el('tr', {},
        el('th', { scope: 'row', style: 'color: var(--text)' }, label, el('br'), el('span', { class: 'muted small mono', style: 'font-weight: 400' }, prop)),
        el('td', { class: value === null ? 'muted' : 'mono' }, value ?? 'not available')))));
      $('#map-link').href = mapLink(position.coords);
      mapWrap.hidden = false;
    }, (err) => {
      done();
      setNotice(error, 'error', errorMessage(err));
    }, { enableHighAccuracy: highAccuracy.checked, timeout: 20000, maximumAge: 0 });
  });
}
