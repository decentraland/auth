import { render, screen } from '@testing-library/react'
import { ClientLoginError } from './ClientLoginError'

jest.mock('@dcl/hooks', () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

jest.mock('../Container', () => ({
  Container: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}))

describe('ClientLoginError', () => {
  describe('when the sign in failed for a generic reason', () => {
    beforeEach(() => {
      render(<ClientLoginError error="Failed to create identity" onTryAgain={jest.fn()} />)
    })

    it('should show the generic client login copy', () => {
      expect(screen.getByText('request_views.client_login_error.title')).toBeInTheDocument()
      expect(screen.getByText('request_views.client_login_error.description')).toBeInTheDocument()
    })
  })

  describe('when the sign in failed because the device clock is off', () => {
    beforeEach(() => {
      render(<ClientLoginError error="Signature timestamp is too far in the future" isClockOutOfSync onTryAgain={jest.fn()} />)
    })

    it('should ask the user to fix their device clock', () => {
      expect(screen.getByText('clock_sync_modal.title')).toBeInTheDocument()
      expect(screen.getByText('clock_sync_modal.message')).toBeInTheDocument()
    })

    it('should not show the generic client login copy', () => {
      expect(screen.queryByText('request_views.client_login_error.title')).not.toBeInTheDocument()
    })
  })
})
