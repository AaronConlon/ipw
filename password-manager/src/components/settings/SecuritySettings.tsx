import React from 'react'
import ChangePasswordSection from './ChangePasswordSection'
import TwoFactorSection from './TwoFactorSection'
import LockPasswordSection from './LockPasswordSection'

export default function SecuritySettings() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">Security</h1>
        <p className="text-gray-600">Manage your account security and devices.</p>
      </div>

      <div className="space-y-8">
        <ChangePasswordSection />
        <TwoFactorSection />
        <LockPasswordSection />
      </div>
    </div>
  )
}