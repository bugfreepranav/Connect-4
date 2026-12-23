/* eslint-disable no-restricted-globals */
import { chooseAiMove } from '../utils/aiPlayer';

self.onmessage = (event) => {
  const { requestId, board, aiPlayer, difficulty } = event.data || {};
  const column = chooseAiMove(board, { aiPlayer, difficulty });
  self.postMessage({ requestId, column });
};
