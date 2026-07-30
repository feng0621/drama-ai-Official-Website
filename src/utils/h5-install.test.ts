import { describe, expect, it } from 'vitest'
import { H5_IOS_INSTALL_URL } from './h5-install'

describe('H5_IOS_INSTALL_URL', () => {
  it('opens the H5 welcome route with the install handoff flag', () => {
    expect(H5_IOS_INSTALL_URL).toBe('https://h5-v1.juverse.ai/#/welcome?install=1')
  })
})
