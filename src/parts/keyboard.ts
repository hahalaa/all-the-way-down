import type { Part } from './index';

export default {
  name: 'Keyboard', group: 'On the desk', inside: 'desk',
  on: 'desk', at: [-1.35, 0.12, 1.75], size: [3.25, 0.3, 1.4], look: [0.25, 0.6],
  says: 'The keyboard notices which switch closed and reports the number of that key.',
  also: 'keys typing input',
  talks: ['usb'],
  holds: 'Key reports',
  software: 'Its own small controller runs one program that watches the switches. The keyboard driver in the operating system reads the reports.',
  claims: ['key-number', 'usb-asks'],
} satisfies Part;
