import { zipSync } from './vendor/fflate.js';

self.onmessage = ({ data }) => {
  const bytes = zipSync({ 'LearnCore.json': new Uint8Array(data) }, { level: 6 });
  self.postMessage(bytes, [bytes.buffer]);
};
