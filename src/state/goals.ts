import { deleteGoal, deleteSaving, insertGoal, insertSaving, updateGoal, updateSaving } from '../data/goals';
import { db } from '../data/open';
import type { NewGoal, NewSaving } from '../domain/goal';
import { useWallet } from './wallet';

/** Every change is stored first, then shown. Each one throws when the phone could not store it. */
export function useGoals() {
  const { goals, refresh } = useWallet();
  return {
    goals,
    saveGoal: (goal: NewGoal, id?: number) => {
      if (id === undefined) insertGoal(db, goal);
      else updateGoal(db, { ...goal, id });
      refresh();
    },
    removeGoal: (id: number) => {
      deleteGoal(db, id);
      refresh();
    },
    saveSaving: (goalId: number, saving: NewSaving, id?: number) => {
      if (id === undefined) insertSaving(db, goalId, saving);
      else updateSaving(db, { ...saving, id });
      refresh();
    },
    removeSaving: (id: number) => {
      deleteSaving(db, id);
      refresh();
    },
  };
}
