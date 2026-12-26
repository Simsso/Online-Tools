// Turns a KeyboardEvent (or any object with the same fields) into plain, displayable data.

export const LOCATIONS = ['standard', 'left', 'right', 'numpad'];

const MODIFIERS = [['ctrlKey', 'Ctrl'], ['altKey', 'Alt'], ['shiftKey', 'Shift'], ['metaKey', 'Meta']];

export function describeKey(e) {
  const modifiers = MODIFIERS.filter(([prop]) => e[prop]).map(([, name]) => name);
  const keyName = e.key === ' ' ? 'Space' : e.key;
  const isModifierKey = ['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(e.key);
  const combo = [...(isModifierKey ? [] : modifiers), keyName].join(' + ');
  return {
    key: e.key,
    keyCode: e.keyCode,
    code: e.code,
    location: LOCATIONS[e.location] ?? String(e.location),
    modifiers,
    repeat: Boolean(e.repeat),
    combo,
  };
}
