import { createContext, use, useState, type ReactNode } from 'react';
import {
  deleteGoal,
  deleteSaving,
  insertGoal,
  insertSaving,
  readGoals,
  updateGoal,
  updateSaving,
} from '../data/goals';
import { db } from '../data/open';
import type { Goal, NewGoal, NewSaving } from '../domain/goal';

/** Every change is stored first, then shown. Each one throws when the phone could not store it. */
type Goals = {
  goals: Goal[];
  saveGoal: (goal: NewGoal, id?: number) => void;
  removeGoal: (id: number) => void;
  saveSaving: (goalId: number, saving: NewSaving, id?: number) => void;
  removeSaving: (id: number) => void;
  /** After all data was replaced: shows what is stored now. */
  readAgain: () => void;
};

const GoalsContext = createContext<Goals | null>(null);

export function GoalsProvider({ children }: { children: ReactNode }) {
  const [goals, setGoals] = useState(() => readGoals(db));
  const show = () => setGoals(readGoals(db));

  const value: Goals = {
    goals,
    saveGoal: (goal, id) => {
      if (id === undefined) insertGoal(db, goal);
      else updateGoal(db, { ...goal, id });
      show();
    },
    removeGoal: (id) => {
      deleteGoal(db, id);
      show();
    },
    saveSaving: (goalId, saving, id) => {
      if (id === undefined) insertSaving(db, goalId, saving);
      else updateSaving(db, { ...saving, id });
      show();
    },
    removeSaving: (id) => {
      deleteSaving(db, id);
      show();
    },
    readAgain: show,
  };
  return <GoalsContext value={value}>{children}</GoalsContext>;
}

export function useGoals(): Goals {
  const goals = use(GoalsContext);
  if (!goals) throw new Error('useGoals needs a GoalsProvider');
  return goals;
}
