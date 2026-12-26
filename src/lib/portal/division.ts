import { cache } from 'react';
import { cookies } from 'next/headers';
import {
  allowedDivisions,
  isDivisionKey,
  type Division,
  type DivisionKey,
} from './division-shared';

/** Cookie remembering which section whole-school staff are currently viewing. */
export const DIVISION_COOKIE = 'cha_portal_division';

export interface DivisionContext {
  /** Section currently in view ('all' = whole school). */
  active: Division;
  /** Section assigned to the signed-in profile ('all' for whole-school roles). */
  profileDivision: Division;
  /** Whether the UI may offer a section switcher. */
  canSwitch: boolean;
  /** Record divisions visible in the active section. */
  allowed: Division[];
  /** Section that new records must be written to, when forced. */
  forcedDivision: DivisionKey | null;
}

function isFamily(role: string | null | undefined) {
  return role === 'parent' || role === 'student';
}

/**
 * Resolves the effective school section for a signed-in portal profile.
 * - Section-scoped staff (profile.division = nursery_primary | high_school)
 *   are always pinned to their own section.
 * - Whole-school staff (division = 'all') may switch to either section via the
 *   cookie; parents/students keep an unrestricted ('all') view because their
 *   rows are already limited to their own linked children by RLS.
 */
export const getDivisionContext = cache(async (profile: {
  role?: string | null;
  division?: string | null;
}): Promise<DivisionContext> => {
  const stored = (await cookies()).get(DIVISION_COOKIE)?.value;
  const profileDivision: Division = isDivisionKey(profile.division) ? profile.division : 'all';
  const staff = Boolean(profile.role) && !isFamily(profile.role);

  let active: Division = 'all';
  if (profileDivision !== 'all') active = profileDivision;
  else if (staff && isDivisionKey(stored)) active = stored;

  return {
    active,
    profileDivision,
    canSwitch: staff && profileDivision === 'all',
    allowed: allowedDivisions(active),
    forcedDivision: profileDivision === 'all' ? null : profileDivision,
  };
});
