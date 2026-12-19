// Framework-independent reference for the stage exercise in docs/stage-lab.md only. No UI or network.
export const zones = ['UR','UC','UL','CR','CC','CL','DR','DC','DL'];

export function anchor(zone) {
  const index = zones.indexOf(zone);
  if (index < 0) throw new Error('Unknown stage zone');
  const points = [0.2, 0.5, 0.8];
  return { x: points[index % 3], y: points[Math.floor(index / 3)] };
}

function act(id) {
  // IDs are scoped by act. Only the first act is present at startup.
  return {
    gear: { 'mic-1': 'DC', 'drums-1': 'UC', 'amp-1': 'CL' },
    people: {
      lead: { zone: 'DC', mix: id + '-M1' },
      drums: { zone: 'UC', mix: id + '-M2' }
    },
    selected: null,
    undo: []
  };
}

export function initial() {
  return { revision: 0, active: 'A', acts: { A: act('A') } };
}

export function summary(state) {
  const { gear, people, selected } = state.acts[state.active];
  const mixIds = Object.values(people).map(p => p.mix).filter(Boolean);
  return {
    gearCount: Object.keys(gear).length,
    peopleCount: Object.keys(people).length,
    mixes: [...new Set(mixIds)],
    selected,
    positions: { ...gear }
  };
}

// Only dispatch recognised operations after resolving the selected act.
// Each call returns a new snapshot or the unchanged state.
export function apply(state, op) {
  if (!['A','B'].includes(op.act)) throw new Error('Specify act A or B');
  if (op.type === 'switch') {
    if (!state.acts[op.act]) throw new Error('Act missing');
    return { ...state, active: op.act };
  }
  if (op.type === 'addAct') {
    if (op.act !== 'B' || state.acts.B) throw new Error('Cannot replace act');
    return { revision: state.revision + 1, active: 'B', acts: { ...state.acts, B: act('B') } };
  }
  if (op.act !== state.active) throw new Error('Confirm active act');
  const current = state.acts[op.act];
  const { undo, ...before } = current;
  const next = { ...current, gear: { ...current.gear }, people: { ...current.people } };
  const commit = (value, edit = true) => ({
    revision: state.revision + Number(edit), active: state.active,
    acts: { ...state.acts, [op.act]: value }
  });
  switch (op.type) {
    case 'select':
    case 'move':
    case 'remove':
      if (!Object.hasOwn(next.gear, op.id)) throw new Error('Unknown equipment');
      if (op.type === 'select') return commit({ ...next, selected: op.id }, false);
      if (op.type === 'move') {
        anchor(op.zone);
        if (next.gear[op.id] === op.zone) return state;
        next.gear[op.id] = op.zone;
      } else {
        delete next.gear[op.id];
        if (next.selected === op.id) next.selected = null;
      }
      break;
    case 'keys':
      if (next.gear['keys-1']) return state;
      next.gear['keys-1'] = 'UL';
      break;
    case 'vocalist':
      if (next.people.second) return state;
      next.people.second = { zone: 'DL', mix: null };
      next.gear['mic-2'] = 'DL';
      break;
    case 'share':
      if (next.people.drums.mix === next.people.lead.mix) return state;
      next.people.drums = { ...next.people.drums, mix: next.people.lead.mix };
      break;
    case 'undo':
      if (!undo.length) return state;
      return commit({ ...undo.at(-1), undo: undo.slice(0, -1) });
    default:
      throw new Error('Unsupported operation');
  }
  return commit({ ...next, undo: [...undo, before] });
}
