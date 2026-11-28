// Stageshow kit (MIT, see LICENSE), trimmed to the parts Celeris's homepage
// demos use. Each part imports its own CSS, so exporting only these keeps the
// demo chunk free of styles for parts it never renders. Exports point at the
// part files, not the folder barrels, for the same reason.

// The stage: the canvas, the script, the cursor, measuring and playback
export { Stage } from './stage'
export type { Act } from './act'
export type { Point } from './measure'
export type { Layout } from './looks'

// Frames
export { Window } from './window'
export { Phone } from './phone'

// Motion
export { Collapse } from './motion/Collapse'
export { Count } from './motion/Count'
export { States } from './motion/States'

// Small parts
export { Meter } from './parts/Meter'
export { Field } from './controls/Field'
export { Segmented } from './controls/Segmented'
export { Badge } from './controls/Badge'
export { Button } from './controls/Button'
