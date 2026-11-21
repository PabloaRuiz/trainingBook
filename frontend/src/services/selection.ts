const KEY = 'trainingBook.selectedPlanningId'

export const planningSelection = {
  get: () => localStorage.getItem(KEY),
  set: (planningId: string) => localStorage.setItem(KEY, planningId),
  clear: () => localStorage.removeItem(KEY),
}
