// Every mutation registers how to put the page back, so the same tab can be measured again without a reload.

const undoSteps: (() => void)[] = []

export const remember = (step: () => void) => {
  undoSteps.push(step)
}

export const undoAll = () => {
  while (undoSteps.length > 0) undoSteps.pop()?.()

  return true
}
