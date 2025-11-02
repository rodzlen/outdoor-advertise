'use client'

import { useEffect, useState } from 'react'
import { LinkCallback } from './LinkCallback'
import { PopupCallback } from './PopupCallback'

export const SocialCallback = () => {
  const [isPopup, setIsPopup] = useState(true)

  useEffect(() => {
    if (!window.opener) {
      setIsPopup(false)
    }
  }, [])

  return isPopup ? <PopupCallback /> : <LinkCallback />
}
