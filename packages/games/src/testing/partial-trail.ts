import { trailFor } from '../trail/stages';

/**
 * A trail with only the first four stages open, for the tests of a partial authorization and of the
 * rules of T1 to T4. Fixed here on purpose: the tests never depend on what is authorized for
 * production (`AUTHORIZED_STAGES`). Only the tests use it.
 */
export const TRAIL_T1_T4 = trailFor(['T1', 'T2', 'T3', 'T4']);
