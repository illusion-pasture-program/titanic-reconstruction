import {calibratedProjection as profile} from './profile-datum.mjs';
import {project} from './deck-fit.mjs';
export {macroReceipt} from './profile-datum.mjs';

export function calibratedProjection(plan,scan){
  return plan.deckFit?(x,y)=>project(plan.deckFit,scan(plan,[x,y])):profile(plan,scan);
}