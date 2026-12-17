import { afterEach, expect, spyOn, test } from 'bun:test'

import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { t } from '#shared/i18n'

import { ServerError } from './server-error'

const renderServerError = async () => {
  const router = createRouter({
    routeTree: createRootRoute({ component: ServerError }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)

  return await screen.findByRole('heading', { level: 1 })
}

afterEach(() => {
  cleanup()
})

test('names the failure and offers a way back to the catalog', async () => {
  const heading = await renderServerError()

  expect(heading.textContent).toBe(t('errors.serverError'))
  expect(screen.getByText(t('errors.serverErrorCode'))).toBeDefined()
  expect(screen.getByRole('link', { name: t('errors.backHome') }).getAttribute('href')).toBe(
    '/#skills',
  )
})

test('reloads the page when asked to try again', async () => {
  const reload = spyOn(window.location, 'reload').mockImplementation(() => undefined)

  await renderServerError()

  fireEvent.click(screen.getByRole('button', { name: t('errors.retry') }))

  expect(reload).toHaveBeenCalledTimes(1)

  reload.mockRestore()
})
