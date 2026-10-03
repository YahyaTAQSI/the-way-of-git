import { Buffer } from 'buffer'

declare global {
  // eslint-disable-next-line vars-on-top, no-var
  var Buffer: typeof import('buffer').Buffer
}

if (typeof globalThis.Buffer === 'undefined') {
  globalThis.Buffer = Buffer
}
