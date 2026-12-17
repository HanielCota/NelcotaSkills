type DialogCommand = 'show-modal' | 'close'

/** Invoker commands are Baseline since December 2025; older Safari ignores them. */
const hasCommands = () => 'command' in HTMLButtonElement.prototype

/** What the browser does for a command button, done by hand where it does not. */
const runByHand = (id: string, command: DialogCommand) => {
  if (hasCommands()) return

  const dialog = document.getElementById(id)

  if (!(dialog instanceof HTMLDialogElement)) return

  if (command === 'close') {
    dialog.close()

    return
  }

  if (!dialog.open) dialog.showModal()
}

/**
 * Props for a button that opens or closes a dialog through the browser's invoker commands
 * (`command` and `commandfor`), with no open state to keep in sync. `onClick` runs first, so it
 * can choose what the dialog shows. Spread the result on a `<button type="button">`.
 */
export const dialogCommand = (id: string, command: DialogCommand, onClick?: () => void) => ({
  command,
  commandfor: id,
  onClick: () => {
    onClick?.()
    runByHand(id, command)
  },
})
