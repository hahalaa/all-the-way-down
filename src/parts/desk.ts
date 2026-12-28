import type { Part } from './index';

export default {
  name: 'The desk', group: 'On the desk', inside: '',
  on: 'desk', at: [0.5, 2.25, -0.4], size: [9, 5, 4], scene: 'desk',
  says: 'Three things here take part when you press a key: the keyboard, the computer and the monitor.',
  also: 'table room start',
  claims: [],
} satisfies Part;
